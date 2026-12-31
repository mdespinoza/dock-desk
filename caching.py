"""What caching saves: five questions about one long handbook.

An AI remembers nothing between calls, so the whole handbook goes along with every question.
With caching, the company keeps the handbook ready for a few minutes and charges much less to read it again.
"""
from pathlib import Path

import settings
import stats
from providers import PROVIDERS, NeedsAPerson

HANDBOOK = Path(__file__).parent / "handbook.txt"
QUESTIONS = [
    "What does it cost to send one 60 pound crate to Denver, and how long does it take?",
    "A customer refused a delivery. What happens to it now?",
    "How do we pack a mirror?",
    "Can we carry a propane tank?",
    "When is the last pickup on Friday, and why?",
]


def instructions():
    """The part that never changes goes first. A cache only works up to the first word that is different."""
    return ("You answer questions from the staff of a small shipping company. Use only the handbook below. "
            "Answer in one or two short sentences.\n\n" + HANDBOOK.read_text(encoding="utf-8"))


def ask(provider_id, key, number, send):
    """Ask one question for real, with caching on."""
    provider, model = PROVIDERS[provider_id], settings.MODELS[provider_id]
    request = provider.build_question(key, model, instructions(), QUESTIONS[number], settings.MAX_TOKENS)
    reply, call = stats.timed_call(send, provider, model, request)
    text, problem, _, _ = provider.read_reply(reply)
    if problem or not text:
        raise NeedsAPerson(f"No complete answer ({problem or 'empty'}).", call)
    return {"question": QUESTIONS[number], "answer": text, **compare(model, call["tokens"]), "seconds": call["seconds"]}


def compare(model, tokens):
    """The cost of one call with caching, and what the same tokens cost at the normal price."""
    cached = tokens.get("cache_read", 0) + tokens.get("cache_write", 0)
    normal = {**tokens, "input": tokens["input"] + cached, "cache_read": 0, "cache_write": 0}
    return {"tokens": tokens, "with": stats.cost(model, tokens), "without": stats.cost(model, normal)}


def estimate():
    """The same five calls, worked out from the price list. No call is made."""
    long, question, answer = len(instructions()) // 4, 20, 60  # One token is about four letters.
    result = []
    for provider_id, provider in PROVIDERS.items():
        model, rows = settings.MODELS[provider_id], []
        for number, words in enumerate(QUESTIONS):
            tokens = {"input": question, "output": answer}
            if number:
                tokens["cache_read"] = long
            elif provider.PAYS_TO_SAVE:
                tokens["cache_write"] = long
            else:
                tokens["input"] += long
            rows.append({"question": words, **compare(model, tokens)})
        result.append({"id": provider_id, "name": provider.NAME, "model": model, "facts": provider.CACHE_FACTS, "rows": rows})
    return {"companies": result, "words": len(instructions().split())}
