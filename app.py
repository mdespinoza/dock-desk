"""Dock Desk: a small practice app that sorts a made-up shipping inbox with AI.

Start it with:   python3 app.py
Stop it with:    Control + C

It needs Python 3.9 or newer and nothing else.
"""
import json
import os
import ssl
import sys
import urllib.error
import urllib.request
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import practice
import settings
import task
from providers import PROVIDERS, NeedsAPerson

HERE = Path(__file__).parent
PORT = 8000


# ---------- Reading files ----------

def read_inbox():
    return {f.name: f.read_text(encoding="utf-8") for f in sorted((HERE / "inbox").glob("*.txt"))}


def saved_key(name):
    """Look for a key on this computer: first in the environment, then in the .env file."""
    if os.environ.get(name):
        return os.environ[name]
    env_file = HERE / ".env"
    if env_file.exists():
        for line in env_file.read_text(encoding="utf-8").splitlines():
            label, _, value = line.partition("=")
            if label.strip() == name:
                return value.strip().strip("\"'")
    return ""


# ---------- Talking to an AI company ----------

def make_request(provider_id, key, model, email_text):
    return PROVIDERS[provider_id].build_request(
        key=key,
        model=model or settings.MODELS[provider_id],
        instructions=task.instructions(),
        message=email_text,
        shape=task.ANSWER_SHAPE,
        max_tokens=settings.MAX_TOKENS,
    )


def send(url, headers, body):
    """Send one request over the internet and return the reply."""
    request = urllib.request.Request(url, data=json.dumps(body).encode(), headers=headers, method="POST")
    with urllib.request.urlopen(request, timeout=120) as reply:
        return json.load(reply)


def sort_email(provider_id, key, model, email_name):
    """Sort one email. Returns the answer and how many tokens it used."""
    email_text = read_inbox()[email_name]
    if provider_id == "practice":
        return {"answer": practice.answer(email_name), "tokens_in": 0, "tokens_out": 0}

    provider = PROVIDERS[provider_id]
    key = key or saved_key(provider.KEY_NAME)
    if not key:
        raise ValueError("Paste an API key first, or choose Practice mode.")
    reply = send(*make_request(provider_id, key, model, email_text))
    text, problem, tokens_in, tokens_out = provider.read_reply(reply)
    if problem:
        raise NeedsAPerson(f"No complete answer ({problem}). A person should read this one.")
    return {"answer": task.check_answer(json.loads(text)), "tokens_in": tokens_in, "tokens_out": tokens_out}


def explain(error):
    """Turn an error into a sentence that a person can act on."""
    if isinstance(error, urllib.error.HTTPError):
        hints = {
            400: "The company did not accept the request. Check the model name and the key.",
            401: "The key was not accepted. Check that it is complete and belongs to this company.",
            403: "This key is not allowed to do that.",
            404: "That model was not found. Check the model name.",
            429: "Too many requests, or the account has no credit. Wait a minute, then check billing.",
        }
        try:
            detail = json.load(error)
            detail = detail[0] if isinstance(detail, list) else detail
            detail = detail["error"]["message"]
        except (ValueError, KeyError, TypeError, IndexError):
            detail = ""
        return f"{hints.get(error.code, 'The company had a problem. Try again.')} (error {error.code}) {detail}".strip()
    if isinstance(error, urllib.error.URLError):
        if isinstance(error.reason, ssl.SSLCertVerificationError):
            return ("Python could not check the website's certificate. On a Mac, open Applications, then the Python folder, "
                    "and run Install Certificates. On a work network, ask who manages it.")
        return "Could not reach the company. Check the internet connection."
    if isinstance(error, json.JSONDecodeError):
        return "The answer was not in the format we asked for. Try again."
    if isinstance(error, (NeedsAPerson, ValueError)):
        return str(error)
    if isinstance(error, TimeoutError):
        return "The company took too long to answer. Try again."
    return f"Something went wrong ({type(error).__name__})."


# ---------- The web page ----------

def setup():
    choices = [{"id": "practice", "name": "Practice mode (no key, no AI)", "model": "", "has_key": True}]
    for provider_id, provider in PROVIDERS.items():
        choices.append({
            "id": provider_id,
            "name": provider.NAME,
            "model": settings.MODELS[provider_id],
            "has_key": bool(saved_key(provider.KEY_NAME)),
        })
    return {"providers": choices, "emails": read_inbox(), "style": settings.REPLY_STYLE}


def preview(email_name):
    """The same job, written the way each company wants it. Nothing is sent and no real key is used."""
    email_text = read_inbox()[email_name]
    result = {}
    for provider_id, provider in PROVIDERS.items():
        url, headers, body = make_request(provider_id, "YOUR-KEY", None, email_text)
        result[provider_id] = {"name": provider.NAME, "url": url, "headers": headers, "body": body}
    return result


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        if not self.from_this_computer():
            return
        if self.path == "/":
            self.reply(200, (HERE / "web" / "index.html").read_bytes(), "text/html; charset=utf-8")
        elif self.path == "/api/setup":
            self.reply_json(200, setup())
        else:
            self.reply_json(404, {"error": "Not found."})

    def do_POST(self):
        if not self.from_this_computer():
            return
        if self.headers.get("Content-Type") != "application/json":
            self.reply_json(400, {"error": "Send JSON."})
            return
        try:
            data = json.loads(self.rfile.read(int(self.headers.get("Content-Length", 0))))
            if data["email"] not in read_inbox():
                raise ValueError("That email is not in the inbox folder.")
            if self.path == "/api/preview":
                self.reply_json(200, preview(data["email"]))
            elif self.path == "/api/sort":
                self.reply_json(200, sort_email(data["provider"], data.get("key", ""), data.get("model", ""), data["email"]))
            else:
                self.reply_json(404, {"error": "Not found."})
        except Exception as error:  # Show every problem on the page instead of stopping the app.
            self.reply_json(400, {"error": explain(error)})

    def from_this_computer(self):
        """Refuse requests that another website tries to send through your browser."""
        if self.headers.get("Host") in (f"127.0.0.1:{self.server.server_port}", f"localhost:{self.server.server_port}"):
            return True
        self.reply_json(403, {"error": "Open the app at the address it printed."})
        return False

    def reply_json(self, status, data):
        self.reply(status, json.dumps(data).encode(), "application/json")

    def reply(self, status, content, kind):
        self.send_response(status)
        self.send_header("Content-Type", kind)
        self.send_header("Content-Length", str(len(content)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(content)

    def log_message(self, *args):
        pass  # Keep the terminal quiet. Keys are never printed.


def main():
    try:
        server = ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
    except OSError:
        sys.exit(f"Port {PORT} is busy. The app may already be running in another window.")
    address = f"http://127.0.0.1:{PORT}"
    print(f"Dock Desk is running at {address}\nPress Control + C to stop it.", flush=True)
    webbrowser.open(address)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")


if __name__ == "__main__":
    main()
