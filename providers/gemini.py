"""Gemini, made by Google. Docs: https://ai.google.dev/gemini-api/docs/structured-output"""

NAME = "Gemini (Google)"
KEY_NAME = "GEMINI_API_KEY"
URL = "https://generativelanguage.googleapis.com/v1beta/interactions"
MODELS_URL = "https://generativelanguage.googleapis.com/v1beta/models/"  # Add a model name to look it up. This is free.
PAYS_TO_SAVE = False
CACHE_FACTS = {"How to turn it on": "Automatic. You cannot mark the text.",
               "How long it is kept": "Not stated. Real calls may miss it and save nothing.",
               "Saving it": "No extra charge",
               "Reading it again": "90% less"}


def headers(key):
    return {
        "x-goog-api-key": key,
        "Content-Type": "application/json",
    }


# ---------- One question, one answer ----------

def build_request(key, model, instructions, message, shape, max_tokens):
    body = {
        "model": model,
        "generation_config": {"max_output_tokens": max_tokens},
        "system_instruction": instructions,
        "input": message,
        "response_format": {"type": "text", "mime_type": "application/json", "schema": shape},
        "store": False,
    }
    return URL, headers(key), body


def read_reply(reply):
    """Returns the text, why it stopped if it is not complete, tokens in and tokens out."""
    parts = [part for step in reply.get("steps", []) if step["type"] == "model_output" for part in step["content"]]
    text = "".join(part["text"] for part in parts if part["type"] == "text")
    problem = None if reply["status"] == "completed" else reply["status"]
    usage = reply["usage"]
    # Google counts thinking separately but charges for it as output, so we add the two together.
    return text, problem, usage["total_input_tokens"], usage["total_output_tokens"] + usage.get("total_thought_tokens", 0)


def read_usage(reply):
    """Google counts cached tokens inside input, but counts thinking apart from output."""
    usage = reply["usage"]
    cache_read = usage.get("total_cached_tokens")
    return {
        "input": usage["total_input_tokens"] - (cache_read or 0),
        "cache_read": cache_read,
        "thinking": usage.get("total_thought_tokens"),
        "output": usage["total_output_tokens"],
    }


# ---------- A conversation about a long text ----------

def build_question(key, model, instructions, said, max_tokens):
    # "said" takes turns: question, answer, question. The last one is the new question.
    # There is nothing to mark. Gemini looks for a beginning that it has seen before.
    talk = [{"type": "model_output" if i % 2 else "user_input", "content": [{"type": "text", "text": words}]}
            for i, words in enumerate(said)]
    body = {
        "model": model,
        "generation_config": {"max_output_tokens": max_tokens},
        "system_instruction": instructions,
        "input": talk,
        "store": False,
    }
    return URL, headers(key), body


# ---------- Several steps ----------

def start(message):
    return [{"type": "user_input", "content": [{"type": "text", "text": message}]}]


def build_step(key, model, instructions, conversation, tools, max_tokens):
    body = {
        "model": model,
        "generation_config": {"max_output_tokens": max_tokens},
        "system_instruction": instructions,
        "input": conversation,
        "tools": [
            {"type": "function", "name": t["name"], "description": t["description"], "parameters": t["shape"]}
            for t in tools
        ],
        "store": False,
    }
    return URL, headers(key), body


def read_step(reply):
    """Returns what to add to the conversation, the tools it asked for, and the same four things as read_reply."""
    steps = reply.get("steps", [])
    calls = [(step["id"], step["name"], step["arguments"]) for step in steps if step["type"] == "function_call"]
    text, problem, tokens_in, tokens_out = read_reply(reply)
    if problem == "requires_action":
        problem = None  # It stopped to ask for a tool. That is normal here.
    return steps, calls, text, problem, tokens_in, tokens_out


def give_results(results):
    return [
        {"type": "function_result", "call_id": call_id, "name": name, "result": [{"type": "text", "text": result}]}
        for call_id, name, result in results
    ]
