"""What one call to the AI used: the time, the tokens and about how much it cost."""
import time

# Dollars for one million tokens. Checked on December 30, 2026.
# Gemini's prices are the ones that start on January 1, 2027.
# Thinking is charged as output. If you use another model, add its prices here.
PRICES = {
    "claude-opus-5-6": {"input": 4.00, "cache_read": 0.20, "cache_write": 5.00, "output": 20.00},
    "gpt-6.3-astra": {"input": 8.00, "cache_read": 0.40, "cache_write": 10.00, "output": 40.00},
    "gemini-3.8-flash": {"input": 1.50, "cache_read": 0.15, "output": 7.50},
}


def timed_call(send, provider, model, request):
    """Send one request. Returns the reply and what it used. Only the wait for the AI is timed."""
    start = time.perf_counter()
    reply = send(*request)
    seconds = time.perf_counter() - start
    # Each company names its tokens differently, so its own file sorts them into the same kinds.
    # A kind that the company did not report is left out.
    tokens = {kind: number for kind, number in provider.read_usage(reply).items() if number is not None}
    written = tokens.get("output", 0) + tokens.get("thinking", 0)
    return reply, {
        "model": reply.get("model") or model,
        "seconds": round(seconds, 2),
        "tokens": tokens,
        "speed": round(written / seconds) if seconds >= 0.01 else None,  # Tokens written each second
        "stopped": reply.get("stop_reason") or reply.get("status"),
        "cost": cost(model, tokens),
        "reply": reply,  # Everything the company sent back, so the page can show it
    }


def cost(model, tokens):
    """An estimate in dollars, or None if we do not know this model's prices."""
    prices = PRICES.get(model)
    if prices is None:
        return None
    return sum(number * prices.get("output" if kind == "thinking" else kind, prices["input"])
               for kind, number in tokens.items()) / 1_000_000
