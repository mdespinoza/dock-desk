"""Claude, made by Anthropic. Docs: https://platform.claude.com/docs/en/api/messages"""

NAME = "Claude (Anthropic)"
KEY_NAME = "ANTHROPIC_API_KEY"


def build_request(key, model, instructions, message, shape, max_tokens):
    url = "https://api.anthropic.com/v1/messages"
    headers = {
        "x-api-key": key,
        "anthropic-version": "2026-10-21",
        "Content-Type": "application/json",
    }
    body = {
        "model": model,
        "max_tokens": max_tokens,
        "system": instructions,
        "messages": [{"role": "user", "content": message}],
        "output_config": {"format": {"type": "json_schema", "schema": shape}},
    }
    return url, headers, body


def read_reply(reply):
    """Returns the text, why it stopped if it is not complete, tokens in and tokens out."""
    text = "".join(part["text"] for part in reply["content"] if part["type"] == "text")
    problem = None if reply["stop_reason"] == "end_turn" else reply["stop_reason"]
    return text, problem, reply["usage"]["input_tokens"], reply["usage"]["output_tokens"]
