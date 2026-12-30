"""Practice mode. No key, no internet, no cost.

These answers were written ahead of time by a person. No AI is involved.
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
