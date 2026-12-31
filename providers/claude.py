"""Claude, made by Anthropic. Docs: https://platform.claude.com/docs/en/api/messages"""

NAME = "Claude (Anthropic)"
KEY_NAME = "ANTHROPIC_API_KEY"
URL = "https://api.anthropic.com/v1/messages"
MODELS_URL = "https://api.anthropic.com/v1/models/"  # Add a model name to look it up. This is free.
PAYS_TO_SAVE = True
CACHE_FACTS = {"How to turn it on": "Mark the text with cache_control",
               "How long it is kept": "5 minutes after each use",
               "Saving it": "25% more, once",
               "Reading it again": "95% less"}


def headers(key):
    return {
        "x-api-key": key,
        "anthropic-version": "2026-10-21",
        "Content-Type": "application/json",
    }


# ---------- One question, one answer ----------

def build_request(key, model, instructions, message, shape, max_tokens):
    body = {
        "model": model,
        "max_tokens": max_tokens,
        "system": instructions,
        "messages": [{"role": "user", "content": message}],
        "output_config": {"format": {"type": "json_schema", "schema": shape}},
    }
    return URL, headers(key), body


def read_reply(reply):
    """Returns the text, why it stopped if it is not complete, tokens in and tokens out."""
    text = "".join(part["text"] for part in reply["content"] if part["type"] == "text")
    problem = None if reply["stop_reason"] == "end_turn" else reply["stop_reason"]
    return text, problem, reply["usage"]["input_tokens"], reply["usage"]["output_tokens"]


def read_usage(reply):
    """Claude counts cached tokens apart from input. Thinking is part of output, so we split it off."""
    usage = reply["usage"]
    thinking = (usage.get("output_tokens_details") or {}).get("thinking_tokens")
    return {
        "input": usage["input_tokens"],
        "cache_read": usage.get("cache_read_input_tokens"),
        "cache_write": usage.get("cache_creation_input_tokens"),
        "thinking": thinking,
        "output": usage["output_tokens"] - (thinking or 0),
    }


# ---------- A conversation about a long text ----------

def build_question(key, model, instructions, said, max_tokens):
    # "said" takes turns: question, answer, question. The last one is the new question.
    # Two marks: one after the handbook, and one after the new question. Claude saves everything up to a mark.
    keep = {"cache_control": {"type": "ephemeral"}}
    messages = [{"role": "assistant" if i % 2 else "user", "content": words} for i, words in enumerate(said)]
    messages[-1]["content"] = [{"type": "text", "text": said[-1], **keep}]
    body = {
        "model": model,
        "max_tokens": max_tokens,
        "system": [{"type": "text", "text": instructions, **keep}],
        "messages": messages,
    }
    return URL, headers(key), body


# ---------- Several steps ----------

def start(message):
    return [{"role": "user", "content": message}]


def build_step(key, model, instructions, conversation, tools, max_tokens):
    body = {
        "model": model,
        "max_tokens": max_tokens,
        "system": instructions,
        "messages": conversation,
        "tools": [
            {"name": t["name"], "description": t["description"], "strict": True, "input_schema": t["shape"]}
            for t in tools
        ],
    }
    return URL, headers(key), body


def read_step(reply):
    """Returns what to add to the conversation, the tools it asked for, and the same four things as read_reply."""
    calls = [(part["id"], part["name"], part["input"]) for part in reply["content"] if part["type"] == "tool_use"]
    text, problem, tokens_in, tokens_out = read_reply(reply)
    if problem == "tool_use":
        problem = None  # It stopped to ask for a tool. That is normal here.
    return [{"role": "assistant", "content": reply["content"]}], calls, text, problem, tokens_in, tokens_out


def give_results(results):
    return [{"role": "user", "content": [
        {"type": "tool_result", "tool_use_id": call_id, "content": result} for call_id, name, result in results
    ]}]
