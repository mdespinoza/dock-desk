"""What caching saves: a conversation with five questions about one long handbook.

An AI remembers nothing between calls. So every call sends the handbook, all the earlier questions and answers,
and the new question. The pile grows with every question.
With caching, the company keeps what it has read for a few minutes and charges much less to read it again.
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
# For practice, written ahead of time.
ANSWERS = [
    "It costs $89.50 and takes 3 working days.",
    "The driver brings it back the same day. We hold it for seven days at no charge. After that, storage costs $6 a day for a pallet and $2 a day for a box.",
    "Stand it on edge and tape an X across the glass. Use two layers of bubble wrap and put cardboard on both sides.",
    "No. We never carry propane tanks.",
    "It is at 2 PM, because the long-distance trucks leave at 3 PM.",
]


def instructions():
    """The part that never changes goes first. A cache only works up to the first word that is different."""
    return ("You answer questions from the staff of a small shipping company. Use only the handbook below. "
            "Answer in one or two short sentences.\n\n" + HANDBOOK.read_text(encoding="utf-8"))


def conversation(earlier):
    """Everything said so far, in order, and then the next question. "earlier" holds the answers we already have."""
    said = [words for pair in zip(QUESTIONS, earlier) for words in pair]
    return said + [QUESTIONS[len(earlier)]]


def ask(provider_id, key, earlier, send):
    """Ask the next question for real, with caching on."""
    provider, model = PROVIDERS[provider_id], settings.MODELS[provider_id]
    request = provider.build_question(key, model, instructions(), conversation(earlier), settings.MAX_TOKENS)
    reply, call = stats.timed_call(send, provider, model, request)
    text, problem, _, _ = provider.read_reply(reply)
    if problem or not text:
        raise NeedsAPerson(f"No complete answer ({problem or 'empty'}).", call)
    return {"question": QUESTIONS[len(earlier)], "answer": text, **compare(model, call["tokens"]), "seconds": call["seconds"]}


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
            before = long + question + (number - 1) * (question + answer) if number else 0  # Sent last time, so it is in the cache
            new = answer + question if number else long + question
            tokens = {"input": 0, "cache_read": before, "cache_write": new} if provider.PAYS_TO_SAVE else {"input": new, "cache_read": before}
            tokens["output"] = answer
            rows.append({"question": words, **compare(model, tokens)})
        result.append({"id": provider_id, "name": provider.NAME, "model": model, "facts": provider.CACHE_FACTS, "rows": rows})
    # Practice uses the first company's prices, with answers written ahead of time.
    rows = [{**row, "answer": answer} for row, answer in zip(result[0]["rows"], ANSWERS)]
    result.insert(0, {**result[0], "id": "practice", "name": "Practice", "rows": rows})
    return {"companies": result, "words": len(instructions().split())}
