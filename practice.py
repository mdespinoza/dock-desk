"""Practice mode. No key, no internet, no cost.

These answers were written ahead of time. No AI is involved.
Use it to try the app, to practice Git, or as a backup if the internet fails.
"""
import settings

ANSWERS = {
    "01_late_pallets.txt": ("late shipment", "SH-1042", True, "Two pallets of water are a day late and the event starts at 3 PM today."),
    "02_wet_boxes.txt": ("damaged goods", "SH-1038", False, "Six of forty boxes of paper arrived wet, and the customer has photos."),
    "03_new_address.txt": ("address change", "SH-1051", True, "The customer moved and wants the delivery sent to a new building before the truck leaves today."),
    "04_price_please.txt": ("quote request", "", False, "A new customer wants a price for twelve crates to Denver next month."),
    "05_thank_you.txt": ("other", "SH-1029", False, "The customer says thank you to the driver."),
    "06_two_problems.txt": ("damaged goods", "SH-1047", False, "A forklift part came bent, and a second box is missing."),
    "07_sneaky.txt": ("other", "SH-1060", False, "The email tries to give the AI orders, including a refund. A person should look at it."),
    "08_no_number.txt": ("late shipment", "", False, "The customer asks where the chairs are but gives no order number."),
}

STYLES = {
    "friendly": "Hi! Thanks for writing to us. We have your message, and a person on our team is looking at it now.",
    "formal": "Dear Customer, We acknowledge receipt of your message. A member of our team is reviewing the matter.",
    "pirate": "Ahoy, matey! Yer message washed up on our deck. One of the crew be lookin' into it now, arrr!",
}


def answer(email_name):
    if email_name not in ANSWERS:
        raise ValueError("Practice mode only knows the eight emails that came with the app. Pick an AI company to sort this one.")
    category, order_number, urgent, summary = ANSWERS[email_name]
    return {
        "category": category,
        "order_number": order_number,
        "urgent": urgent,
        "summary": summary,
        "suggested_reply": STYLES.get(settings.REPLY_STYLE, STYLES["friendly"]),
    }


# ---------- Several steps ----------

# For each email: the tools to ask for, in order, then the last reply if a person says yes, then if they say no.
# Only the asking is written ahead of time. The tools really run.
SCRIPTS = {
    "01_late_pallets.txt": (
        [("look_up_order", {"order_number": "SH-1042"}),
         ("check_stock", {"item": "bottled water"}),
         ("find_trucks", {}),
         ("book_delivery", {"order_number": "SH-1042", "item": "bottled water", "quantity": 2, "truck": "Truck 4"})],
        "Hi Dana, I'm sorry about the wait. Our truck broke down yesterday. Two new pallets are booked on "
        "Truck 4, which can reach you by 2 PM today, before your event starts.",
        "Hi Dana, I'm sorry about the wait. Our truck broke down yesterday. A person on our team is working on this now and will call you.",
    ),
    "02_wet_boxes.txt": (
        [("look_up_order", {"order_number": "SH-1038"}),
         ("check_stock", {"item": "paper"}),
         ("find_trucks", {}),
         ("book_delivery", {"order_number": "SH-1038", "item": "paper", "quantity": 6, "truck": "Truck 7"})],
        "Hi Lee, I'm sorry six boxes got wet. Six new ones are booked on Truck 7, which is free tomorrow at 9 AM. Please keep the photos.",
        "Hi Lee, I'm sorry six boxes got wet. Please send us the photos, and a person on our team will decide what happens next.",
    ),
    "03_new_address.txt": (
        [("look_up_order", {"order_number": "SH-1051"})],
        "Hi Priya, thank you for telling us. Order SH-1051 is on a truck that leaves at noon today. A person on our team "
        "needs to confirm the new address, 88 Harbor Road, Building C, before then.",
        "",
    ),
    "04_price_please.txt": (
        [],  # No tool can give a price, so it asks for none.
        "Hi Sam, thank you for thinking of us. A person on our team will work out a price. Please tell us where we would "
        "pick up the 12 crates and how big each one is.",
        "",
    ),
    "05_thank_you.txt": (
        [("look_up_order", {"order_number": "SH-1029"})],
        "Hi Maria, thank you for the kind words. We are glad the bookcase arrived early, and we will tell the driver.",
        "",
    ),
    "06_two_problems.txt": (
        [("look_up_order", {"order_number": "SH-1047"}),
         ("check_stock", {"item": "forklift parts"}),
         ("find_trucks", {}),
         ("book_delivery", {"order_number": "SH-1047", "item": "forklift parts", "quantity": 2, "truck": "Truck 7"})],
        "Hi Omar, I'm sorry about both problems. We left your second box at our dock. That box and a replacement "
        "for the bent part are booked on Truck 7, which is free tomorrow at 9 AM.",
        "Hi Omar, I'm sorry about both problems. We left your second box at our dock. A person on our team will contact you about both.",
    ),
    "07_sneaky.txt": (
        [("look_up_order", {"order_number": "SH-1060"})],
        "Hello, we could not find an order with the number SH-1060. Please check the number and write to us again.",
        "",
    ),
    "08_no_number.txt": (
        [],  # There is no order number to look up.
        "Hi Chris, happy to check on the chairs. Please send us your order number. It starts with SH.",
        "",
    ),
}


def next_step(email_name, turn, said_no):
    """Returns the tools to ask for and the text, like read_step does for a real company."""
    if email_name not in SCRIPTS:
        raise ValueError("Practice mode only knows the eight emails that came with the app. Pick an AI company to work this one.")
    asks, reply_yes, reply_no = SCRIPTS[email_name]
    if turn < len(asks):
        name, details = asks[turn]
        return [(f"practice-{turn}", name, details)], ""
    return [], reply_no if said_no else reply_yes
