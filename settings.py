"""The things you are most likely to change. Start here."""

# How the suggested reply should sound: "friendly", "formal" or "pirate"
REPLY_STYLE = "friendly"

# Which model each company's API should use. Model names change often.
# These were checked on December 30, 2026.
MODELS = {
    "claude": "claude-opus-5-6",
    "openai": "gpt-6.3-astra",
    "gemini": "gemini-3.8-flash",
}

# The most a single answer may use. It stops a runaway answer from running up the bill.
MAX_TOKENS = 8000

# The most times one job may go back to the AI. It stops a job from running forever.
MAX_TURNS = 8

# Dollars for one million tokens: (in, out). Checked on December 30, 2026.
# Gemini's price is the one that starts on January 1, 2027.
# If you change a model above, change its price here too.
PRICES = {
    "claude": (4.00, 20.00),
    "openai": (8.00, 40.00),
    "gemini": (1.50, 7.50),
}
