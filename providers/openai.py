"""ChatGPT's models, made by OpenAI. Docs: https://developers.openai.com/api/docs/guides/structured-outputs"""

NAME = "OpenAI"
KEY_NAME = "OPENAI_API_KEY"


def build_request(key, model, instructions, message, shape, max_tokens):
    url = "https://api.openai.com/v1/responses"
    headers = {
        "Authorization": f"Bearer {key}",
        "Content-Type": "application/json",
    }
    body = {
        "model": model,
        "max_output_tokens": max_tokens,
        "instructions": instructions,
        "input": message,
        "text": {"format": {"type": "json_schema", "name": "sorted_email", "strict": True, "schema": shape}},
        "store": False,
    }
    return url, headers, body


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
