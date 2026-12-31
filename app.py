"""Dock Desk: a small practice app that sorts a made-up shipping inbox with AI.

Start it with:   python3 app.py
Stop it with:    Control + C

It needs Python 3.9 or newer and nothing else.
"""
import json
import os
import re
import re
import ssl
import sys
import urllib.error
import urllib.request
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import caching
import practice
import settings
import stats
import steps
import task
import tools
from providers import PROVIDERS, NeedsAPerson

HERE = Path(__file__).parent
PORT = 8000

# The only files the page may load, and what kind of file each one is
WEB_FILES = {
    "/": ("index.html", "text/html; charset=utf-8"),
    "/style.css": ("style.css", "text/css; charset=utf-8"),
    "/otter.js": ("otter.js", "text/javascript; charset=utf-8"),
    "/page.js": ("page.js", "text/javascript; charset=utf-8"),
    "/fonts/geist.woff2": ("fonts/geist.woff2", "font/woff2"),
    "/fonts/geist-mono.woff2": ("fonts/geist-mono.woff2", "font/woff2"),
}
STARTED_WITH = {}  # What the Python files said when the app started
JOBS = {}  # The step-by-step jobs that are not finished yet


# ---------- Reading files ----------

def read_inbox():
    return {f.name: f.read_text(encoding="utf-8") for f in sorted((HERE / "inbox").glob("*.txt"))}


def read_code():
    return {f.relative_to(HERE).as_posix(): f.read_bytes() for f in [*HERE.glob("*.py"), *HERE.glob("providers/*.py")]}


def needs_restart():
    """Python reads its files once, when the app starts. True if you changed one or switched branches since then."""
    return bool(STARTED_WITH) and read_code() != STARTED_WITH


def saved_key(name):
    """Look for a key on this computer: first in the environment, then in the .env file."""
    if os.environ.get(name):
        return os.environ[name]
    for line in read_env_file():
        label, _, value = line.partition("=")
        if label.strip() == name:
            return value.strip().strip("\"'")
    return ""


def read_env_file():
    env_file = HERE / ".env"
    return env_file.read_text(encoding="utf-8").splitlines() if env_file.exists() else []


def save_key(name, key):
    """Keep one key in the .env file, or remove it if the key is empty. Other lines stay as they are."""
    key = key.strip()
    if key and not re.fullmatch(r"[A-Za-z0-9._~+/=:-]{8,500}", key):
        raise ValueError("That does not look like a key. Copy it again, with no spaces or line breaks.")
    ignore_file = HERE / ".gitignore"
    if key and not (ignore_file.exists() and ".env" in ignore_file.read_text(encoding="utf-8").splitlines()):
        raise ValueError("Not saved. The .gitignore file must have a line that says .env, or Git could publish your key.")
    lines = [line for line in read_env_file() if line.partition("=")[0].strip() != name]
    if key:
        lines.append(f"{name}={key}")
    # 0o600 means that only you can open the file. Windows uses the folder's own rules instead.
    with open(os.open(HERE / ".env", os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600), "w", encoding="utf-8") as file:
        file.write("".join(line + "\n" for line in lines))
    os.chmod(HERE / ".env", 0o600)


def list_keys():
    """What the Keys screen shows. It gets the last four characters, never the whole key."""
    result = []
    for provider_id, provider in PROVIDERS.items():
        key = saved_key(provider.KEY_NAME)
        result.append({
            "id": provider_id,
            "name": provider.NAME,
            "ending": key[-4:],
            "locked": bool(os.environ.get(provider.KEY_NAME)),  # Set outside the app, so the app cannot change it.
        })
    return {"keys": result}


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


def check_key(provider_id):
    """See if a saved key works by looking up the model. No email is sent and it costs nothing."""
    provider, model = PROVIDERS[provider_id], settings.MODELS[provider_id]
    request = urllib.request.Request(provider.MODELS_URL + model, headers=provider.headers(saved_key(provider.KEY_NAME)))
    try:
        with urllib.request.urlopen(request, timeout=20):
            return {"message": f"This key works, and it can use {model}. This does not check your credit."}
    except urllib.error.HTTPError as error:
        if error.code == 404:
            raise ValueError(f"The company did not find the model {model} for this key. You can change it in settings.py.")
        if error.code == 403:
            raise ValueError("This key may not look up models. It may still work. Sort one email to find out.")
        raise


def sort_email(provider_id, key, model, email_name):
    """Sort one email. Returns the answer and how many tokens it used."""
    email_text = read_inbox()[email_name]
    if provider_id == "practice":
        return {"answer": practice.answer(email_name), "tokens_in": 0, "tokens_out": 0, "call": None}

    provider = PROVIDERS[provider_id]
    key = key or saved_key(provider.KEY_NAME)
    if not key:
        raise ValueError("Press Keys to add an API key first, or choose Practice mode.")
    model = model or settings.MODELS[provider_id]
    reply, call = stats.timed_call(send, provider, model, make_request(provider_id, key, model, email_text))
    text, problem, tokens_in, tokens_out = provider.read_reply(reply)
    if problem:
        raise NeedsAPerson(f"No complete answer ({problem}). A person should read this one.", call)
    try:
        answer = task.check_answer(json.loads(text))
    except ValueError:
        raise NeedsAPerson("The answer was not in the format we asked for. Try again.", call)
    return {"answer": answer, "tokens_in": tokens_in, "tokens_out": tokens_out, "call": call}


def start_job(provider_id, key, model, email_name):
    """Begin working one email step by step. steps.py holds the loop."""
    if provider_id != "practice":
        key = key or saved_key(PROVIDERS[provider_id].KEY_NAME)
        if not key:
            raise ValueError("Press Keys to add an API key first, or choose Practice mode.")
    job = steps.Job(provider_id, key, model or settings.MODELS.get(provider_id), email_name, read_inbox()[email_name], send)
    JOBS[job.id] = job
    while len(JOBS) > 20:  # Forget old jobs that nobody finished.
        JOBS.pop(next(iter(JOBS)))
    return {"job": job.id}


def continue_job(job_id, approved):
    if job_id not in JOBS:
        raise ValueError("That job has ended. Start it again.")
    result = JOBS[job_id].next(approved)
    if result["state"] == "done":
        JOBS.pop(job_id, None)
    return result


def ask_handbook(provider_id, earlier):
    """The next question for the caching example. caching.py explains it."""
    key = saved_key(PROVIDERS[provider_id].KEY_NAME)
    if not key:
        raise ValueError("Press Keys to add an API key first.")
    return caching.ask(provider_id, key, earlier, send)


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
        if re.search(r"\b0 \S+ tokens per minute", detail):
            return ("This key works, but its workspace is limited to 0 tokens a minute, so every call is refused. "
                    "On the company's site, raise that workspace's limit, or make a key in another workspace. (error 429)")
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
    choices = [{"id": "practice", "name": "Practice (no key)", "model": "", "has_key": True, "price": (0, 0)}]
    for provider_id, provider in PROVIDERS.items():
        choices.append({
            "id": provider_id,
            "name": provider.NAME,
            "model": settings.MODELS[provider_id],
            "has_key": bool(saved_key(provider.KEY_NAME)),
            "price": settings.PRICES[provider_id],
        })
    return {"providers": choices, "emails": read_inbox(), "style": settings.REPLY_STYLE}


def preview(email_name):
    """The same job, written the way each company wants it. Nothing is sent and no real key is used."""
    email_text = read_inbox()[email_name]
    result = []
    for provider_id, provider in PROVIDERS.items():
        first_step = provider.build_step("YOUR-KEY", settings.MODELS[provider_id], task.step_instructions(),
                                         provider.start(email_text), tools.TOOLS, settings.MAX_TOKENS)
        result.append({
            "name": provider.NAME,
            "sort": make_request(provider_id, "YOUR-KEY", None, email_text),
            "steps": first_step,
            "caching": provider.build_question("YOUR-KEY", settings.MODELS[provider_id], caching.instructions(),
                                               caching.conversation(caching.ANSWERS[:1]), settings.MAX_TOKENS),
        })
    return {"companies": result}


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        if not self.from_this_computer():
            return
        if self.path in WEB_FILES:
            name, kind = WEB_FILES[self.path]
            self.reply(200, (HERE / "web" / name).read_bytes(), kind)
        elif self.path == "/api/setup":
            self.reply_json(200, setup())
        elif self.path == "/api/keys":
            self.reply_json(200, list_keys())
        elif self.path == "/api/restart":
            self.reply_json(200, {"needed": needs_restart()})
        elif self.path == "/api/caching":
            self.reply_json(200, caching.estimate())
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
            if self.path == "/api/job/next":
                self.reply_json(200, continue_job(data["job"], data.get("approved")))
                return
            if self.path == "/api/keys":
                save_key(PROVIDERS[data["provider"]].KEY_NAME, data["key"])
                self.reply_json(200, list_keys())
                return
            if self.path == "/api/keys/check":
                self.reply_json(200, check_key(data["provider"]))
                return
            if self.path == "/api/caching":
                self.reply_json(200, ask_handbook(data["provider"], data["earlier"]))
                return
            if data["email"] not in read_inbox():
                raise ValueError("That email is not in the inbox folder.")
            if self.path == "/api/preview":
                self.reply_json(200, preview(data["email"]))
            elif self.path == "/api/sort":
                self.reply_json(200, sort_email(data["provider"], data.get("key", ""), data.get("model", ""), data["email"]))
            elif self.path == "/api/job/start":
                self.reply_json(200, start_job(data["provider"], data.get("key", ""), data.get("model", ""), data["email"]))
            else:
                self.reply_json(404, {"error": "Not found."})
        except Exception as error:  # Show every problem on the page instead of stopping the app.
            self.reply_json(400, {"error": explain(error), "call": getattr(error, "call", None)})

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
        sys.exit(f"Port {PORT} is busy. Dock Desk may already be running. Open http://127.0.0.1:{PORT} to see it.\n"
                 "To start it again, find the window where it runs, press Control + C there, and come back here.")
    STARTED_WITH.update(read_code())
    address = f"http://127.0.0.1:{PORT}"
    print(f"Dock Desk is running at {address}\nPress Control + C to stop it.", flush=True)
    webbrowser.open(address)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")


if __name__ == "__main__":
    main()
