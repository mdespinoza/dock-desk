# Dock Desk

A small practice app for learning how a program talks to an AI, and how Git keeps track of the work.

A made-up shipping company has eight made-up emails in its inbox. The app shows two ways to use an AI:

- **Sort this email.** One question, one answer. The AI returns the same five things every time: the topic, the order number, whether it is urgent, a short summary and a suggested reply.
- **Solve it step by step.** The AI asks the program to look things up, one step after another. Before anything is booked, the program stops and waits for a person to say yes.

It never sends a reply to anyone, and no real truck moves. It is for training, not for real work.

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

Open any email and press **Show the request** to see all three side by side.

| | Claude | OpenAI | Gemini |
|---|---|---|---|
| The key goes in | `x-api-key` | `Authorization` | `x-goog-api-key` |
| Our instructions | `system` | `instructions` | `system_instruction` |
| The email | `messages` | `input` | `input` |
| The answer shape | `output_config` | `text` | `response_format` |
| The limit | `max_tokens` | `max_output_tokens` | `generation_config` |
| Finished normally | `end_turn` | `completed` | `completed` |

For work that takes several steps, they also differ in how tools are listed and used:

| | Claude | OpenAI | Gemini |
|---|---|---|---|
| A tool's fields are listed in | `input_schema` | `parameters` | `parameters` |
| The AI asks for a tool with | `tool_use` | `function_call` | `function_call` |
| We hand back the result with | `tool_result` | `function_call_output` | `function_result` |

The answer shape itself is the same for all three. It is a standard format called JSON Schema.

Each company also offers its own ready-made Python package. This app does not use them, so that you can see exactly what is sent.

## How the step-by-step job works

1. The program sends the email and a list of tools to the AI.
2. The AI cannot use a tool. It can only ask. The program runs the tool and sends back what it found.
3. This repeats until the AI writes its last reply.

Looking something up is harmless, so the program just does it. Booking a delivery changes something, so the program waits for a person. That rule is in the code, in `steps.py`, and the AI cannot skip it.

In practice mode, only the AI's part is written ahead of time. The tools really run. It works for emails 01, 02, 06 and 07.

## What is in the folder

| File | What it does |
|---|---|
| `settings.py` | The reply style and the model names. Start here. |
| `task.py` | The instructions, and the exact shape every sorted answer must have |
| `tools.py` | What the AI may ask for, and the made-up orders, stock and trucks |
| `steps.py` | The step-by-step loop, and the stop for a person |
| `providers/` | One short file for each company |
| `practice.py` | The answers for practice mode, written ahead of time |
| `inbox/` | The made-up emails. Add your own `.txt` file and refresh the page. |
| `app.py` | Runs the page and sends the requests |
| `web/index.html` | The page you see |
| `tests/` | Checks that run without a key |
| `GIT_DEMO.md` | A step-by-step tour of Git, using this folder |

## Things to try

1. Sort `07_sneaky.txt` with a real AI. The email tries to give the AI orders. Does it obey?
2. Solve `01_late_pallets.txt` step by step, and say **No** when it asks. How does the reply change?
3. Change `REPLY_STYLE` in `settings.py`, then stop and restart the app.
4. Add an order or a truck in `tools.py` and write an email that needs it.
5. Sort the same email with two companies and compare.

## Run the checks

```
python3 -m unittest discover tests
```

Model names were checked on December 30, 2026. If a company says a model was not found, look up its current name and change it in `settings.py`.
