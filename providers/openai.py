"""ChatGPT's models, made by OpenAI. Docs: https://developers.openai.com/api/docs/guides/structured-outputs"""
import json

NAME = "OpenAI"
KEY_NAME = "OPENAI_API_KEY"
URL = "https://api.openai.com/v1/responses"
MODELS_URL = "https://api.openai.com/v1/models/"  # Add a model name to look it up. This is free.
PAYS_TO_SAVE = True
CACHE_FACTS = {"How to turn it on": "On by default. This example marks the text.",
               "How long it is kept": "30 minutes",
               "Saving it": "25% more, once",
               "Reading it again": "95% less"}


def headers(key):
    return {
        "Authorization": f"Bearer {key}",
        "Content-Type": "application/json",
    }


# ---------- One question, one answer ----------

def build_request(key, model, instructions, message, shape, max_tokens):
    body = {
        "model": model,
        "max_output_tokens": max_tokens,
        "instructions": instructions,
        "input": message,
        "text": {"format": {"type": "json_schema", "name": "sorted_email", "strict": True, "schema": shape}},
        "store": False,
    }
    return URL, headers(key), body


def read_reply(reply):
    """Returns the text, why it stopped if it is not complete, tokens in and tokens out."""
    parts = [part for item in reply["output"] if item["type"] == "message" for part in item["content"]]
    text = "".join(part["text"] for part in parts if part["type"] == "output_text")
    problem = None
    if reply["status"] != "completed":
        problem = (reply.get("incomplete_details") or {}).get("reason") or reply["status"]
    elif any(part["type"] == "refusal" for part in parts):
        problem = "refusal"
    return text, problem, reply["usage"]["input_tokens"], reply["usage"]["output_tokens"]


def read_usage(reply):
    """OpenAI counts cached tokens inside input, and thinking inside output, so we split both off."""
    usage = reply["usage"]
    details = usage.get("input_tokens_details") or {}
    cache_read, cache_write = details.get("cached_tokens"), details.get("cache_write_tokens")
    thinking = (usage.get("output_tokens_details") or {}).get("reasoning_tokens")
    return {
        "input": usage["input_tokens"] - (cache_read or 0) - (cache_write or 0),
        "cache_read": cache_read,
        "cache_write": cache_write,
        "thinking": thinking,
        "output": usage["output_tokens"] - (thinking or 0),
    }


# ---------- A conversation about a long text ----------

def build_question(key, model, instructions, said, max_tokens):
    # "said" takes turns: question, answer, question. The last one is the new question.
    # The mark cannot go in "instructions", so the handbook is sent as a message from the developer.
    # Every question keeps its mark, because OpenAI looks for what it saved at the marks.
    def marked(role, words):
        return {"role": role, "content": [{"type": "input_text", "text": words, "prompt_cache_breakpoint": {"mode": "explicit"}}]}

    talk = [{"role": "assistant", "content": words} if i % 2 else marked("user", words) for i, words in enumerate(said)]
    body = {
        "model": model,
        "max_output_tokens": max_tokens,
        "prompt_cache_options": {"mode": "explicit"},
        "input": [marked("developer", instructions), *talk],
        "store": False,
    }
    return URL, headers(key), body


# ---------- Several steps ----------

def start(message):
    return [{"role": "user", "content": message}]


def build_step(key, model, instructions, conversation, tools, max_tokens):
    body = {
        "model": model,
        "max_output_tokens": max_tokens,
        "instructions": instructions,
        "input": conversation,
        "tools": [
            {"type": "function", "name": t["name"], "description": t["description"], "strict": True, "parameters": t["shape"]}
            for t in tools
        ],
        "store": False,
    }
    return URL, headers(key), body


def read_step(reply):
    """Returns what to add to the conversation, the tools it asked for, and the same four things as read_reply."""
    text, problem, tokens_in, tokens_out = read_reply(reply)
    calls = [
        (item["call_id"], item["name"], json.loads(item["arguments"]))  # OpenAI sends the details as text.
        for item in reply["output"] if item["type"] == "function_call" and not problem
    ]
    return reply["output"], calls, text, problem, tokens_in, tokens_out


def give_results(results):
    return [{"type": "function_call_output", "call_id": call_id, "output": result} for call_id, name, result in results]
