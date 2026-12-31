"""The things the AI may ask our program to do, and the made-up records behind them.

The AI never touches these records. It can only ask. This file does the work.
"""

ORDERS = {
    "SH-1029": "1 bookcase. Delivered early this morning.",
    "SH-1038": "40 boxes of paper. Delivered this morning.",
    "SH-1042": "2 pallets of bottled water. Not delivered. The truck broke down yesterday.",
    "SH-1047": "2 boxes of forklift parts. 1 was delivered. 1 was left at our dock by mistake.",
    "SH-1051": "4 desks. On a truck that leaves at noon today.",
}
STOCK = {"bottled water": 6, "paper": 90, "forklift parts": 3}
TRUCKS = {"Truck 4": "Free now. Can arrive by 2 PM today.", "Truck 7": "Free tomorrow at 9 AM.", "Truck 9": "Free today at 1 PM."}


def look_up_order(order_number):
    return ORDERS.get(order_number, "There is no order with that number.")


def check_stock(item):
    if item not in STOCK:
        return "That is not on our list. Items: " + ", ".join(STOCK)
    return f"{STOCK[item]} in the warehouse."


def find_trucks():
    return " ".join(f"{name}: {when}" for name, when in TRUCKS.items())


def book_delivery(order_number, item, quantity, truck):
    if order_number not in ORDERS or truck not in TRUCKS or not 0 < quantity <= STOCK.get(item, 0):
        return "Not booked. Check the order number, the item, the quantity and the truck."
    return f"Booked: {quantity} of {item} for {order_number} on {truck}."  # Practice only. Nothing really moves.


def describe(function, description, needs_approval=False, **fields):
    """One tool, described once. Each file in providers/ rewrites it the way its company wants."""
    return {
        "name": function.__name__,
        "description": description,
        "needs_approval": needs_approval,
        "run": function,
        "shape": {
            "type": "object",
            "properties": {name: {"type": kind} for name, kind in fields.items()},
            "required": list(fields),
            "additionalProperties": False,
        },
    }


TOOLS = [
    describe(look_up_order, "Find out what is in an order and where it is.", order_number="string"),
    describe(check_stock, "See how many of an item we have. Items: " + ", ".join(STOCK) + ".", item="string"),
    describe(find_trucks, "See which trucks are free and when."),
    # Looking is harmless. This one changes something, so a person must say yes first.
    describe(book_delivery, "Book a truck to deliver items from the warehouse.", needs_approval=True,
             order_number="string", item="string", quantity="integer", truck="string"),
]


def find_tool(name):
    return next((tool for tool in TOOLS if tool["name"] == name), None)


def run_tool(name, details):
    """Run one tool. A bad request gets a plain answer back, so the AI can try again."""
    tool = find_tool(name)
    if tool is None:
        return "There is no tool with that name."
    kinds = {"string": str, "integer": int}
    fields = tool["shape"]["properties"]
    if set(details) != set(fields) or any(type(details[f]) is not kinds[fields[f]["type"]] for f in fields):
        return "The details were not filled in correctly."
    return tool["run"](**details)
