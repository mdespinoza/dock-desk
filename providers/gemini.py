"""Gemini, made by Google. Docs: https://ai.google.dev/gemini-api/docs/structured-output"""

NAME = "Gemini (Google)"
KEY_NAME = "GEMINI_API_KEY"


def build_request(key, model, instructions, message, shape, max_tokens):
    url = "https://generativelanguage.googleapis.com/v1beta/interactions"
    headers = {
        "x-goog-api-key": key,
        "Content-Type": "application/json",
    }
    body = {
        "model": model,
        "generation_config": {"max_output_tokens": max_tokens},
        "system_instruction": instructions,
        "input": message,
        "response_format": {"type": "text", "mime_type": "application/json", "schema": shape},
        "store": False,
    }
    return url, headers, body


def read_reply(reply):
    """Returns the text, why it stopped if it is not complete, tokens in and tokens out."""
    parts = [part for step in reply.get("steps", []) if step["type"] == "model_output" for part in step["content"]]
    text = "".join(part["text"] for part in parts if part["type"] == "text")
    problem = None if reply["status"] == "completed" else reply["status"]
    usage = reply["usage"]
    # Google counts thinking separately but charges for it as output, so we add the two together.
    return text, problem, usage["total_input_tokens"], usage["total_output_tokens"] + usage.get("total_thought_tokens", 0)
