# Dock Desk

A small practice app for learning how a program talks to an AI, and how Git keeps track of the work.

A made-up shipping company has eight made-up emails in its inbox. The app sends each one to an AI and gets back the same five things every time: what it is about, the order number, whether it is urgent, a short summary, and a suggested reply. It never sends a reply to anyone.

It works with **Claude**, **OpenAI** or **Gemini**. You bring the key. There is also a practice mode that needs no key.

## Run it

You need Python 3.9 or newer. There is nothing else to install.

```
python3 app.py
```

On Windows, type `python app.py`. A page opens in your browser. To stop the app, press Control + C.

## Use your own key

A key is like a password that also pays the bill. Pick one company:

| Company | Where to get a key | Name in the `.env` file |
|---|---|---|
| Claude | https://platform.claude.com | `ANTHROPIC_API_KEY` |
| OpenAI | https://platform.openai.com | `OPENAI_API_KEY` |
| Gemini | https://aistudio.google.com | `GEMINI_API_KEY` |

Then do one of these:

- **Paste it into the page.** It is gone when you close or refresh the page.
- **Keep it in a file.** Copy `.env.example`, name the copy `.env`, and add your key. Git ignores that file.

If a key ever ends up on GitHub, deleting the file is not enough, because Git remembers old versions. Cancel the key on the company's site and make a new one.

An API account is usually separate from a chat subscription and has its own bill.

**Use made-up emails only.** What you send goes to the company you picked. Google says it may use content from its free tier to improve its products.

## The main idea: one job, three ways to ask

Press **Show the request** on any email to see all three side by side.

| | Claude | OpenAI | Gemini |
|---|---|---|---|
| The key goes in | `x-api-key` | `Authorization` | `x-goog-api-key` |
| Our instructions | `system` | `instructions` | `system_instruction` |
| The email | `messages` | `input` | `input` |
| The answer shape | `output_config` | `text` | `response_format` |
| The limit | `max_tokens` | `max_output_tokens` | `generation_config` |
| Finished normally | `end_turn` | `completed` | `completed` |

The answer shape itself is the same for all three. It is a standard format called JSON Schema.

Each company also offers its own ready-made Python package. This app does not use them, so that you can see exactly what is sent.

## What is in the folder

| File | What it does |
|---|---|
| `settings.py` | The reply style and the model names. Start here. |
| `task.py` | The instructions, and the exact shape every answer must have |
| `providers/` | One short file for each company |
| `practice.py` | The answers for practice mode, written by hand |
| `inbox/` | The made-up emails. Add your own `.txt` file and refresh the page. |
| `app.py` | Runs the page and sends the requests |
| `web/index.html` | The page you see |
| `tests/` | Checks that run without a key |
| `GIT_DEMO.md` | A step-by-step tour of Git, using this folder |

## Things to try

1. Sort `07_sneaky.txt` with a real AI. The email tries to give the AI orders. Does it obey?
2. Change `REPLY_STYLE` in `settings.py`, then stop and restart the app.
3. Sort the same email with two companies and compare.

## Run the checks

```
python3 -m unittest discover tests
```

Model names were checked on December 30, 2026. If a company says a model was not found, look up its current name and change it in `settings.py`.
