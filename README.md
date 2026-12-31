<p align="center">
  <img src="docs/title.svg" width="100%" alt="Dock Desk. Otto the sea otter floats by with a box. The AI looks things up, a person says yes, and a reply is ready.">
</p>

> [!NOTE]
> **This is a training example, not a product.** The shipping company, the customers and the orders are made up. So is the team in the history, except for Mark. It never sends an email, and no real truck moves.

## Watch it work

A customer's water is late. The AI looks into it one step at a time. Before anything is booked, the program stops and waits for a person.

<p><img src="docs/demo.gif" width="100%" alt="The app solves an email. It looks up the order, checks the stock, finds a truck, waits for a person to press Yes, and drafts a reply. Then it shows the same request written for Claude, OpenAI and Gemini, and what caching saves."></p>

*Filmed in practice mode, where the AI's part is written ahead of time.*

## Run it in one minute

You need Python 3.9 or newer, and Git. There is nothing else to install.

```
git clone https://github.com/mdespinoza/dock-desk.git
cd dock-desk
python3 app.py
```

On Windows, type `python app.py`. A page opens in your browser. Choose **Practice mode**, open Dana's email and press **Solve step by step**. New here? Press **Show me around** and Otto the sea otter gives you a short tour. To stop the app, press Control + C.

## What you can learn here

| | Try this | See |
|---|---|---|
| **APIs** | Press **Compare requests** and look at one job written three ways | [One job, three ways to ask](#one-job-three-ways-to-ask) |
| **AI agents** | Say **No** when the program asks, and watch the reply change | [Who does what](#who-does-what) |
| **Cost** | Use a real key, and read what each call used: cost, time, speed and kinds of tokens | [What a call costs](#what-a-call-costs) |
| **Caching** | Press **Caching**, then **Ask them**, and see what a five-question conversation costs with and without it | [What caching saves](#what-caching-saves) |
| **Many jobs** | Press **Sort all** and watch each answer come in | A window shows every email as the AI works through the inbox |
| **Tokens** | Press **Usage** and see what is using the most | [Where the tokens go](#where-the-tokens-go) |
| **Choosing an AI** | Press **Compare companies** and run one email on two or three at once | [Compare the companies](#compare-the-companies) |
| **Git** | Settle three conflicts between teammates | [The team and its branches](#the-team-and-its-branches) |

## One job, three ways to ask

Claude, OpenAI and Gemini can all do this job. Each one wants the request written its own way.

<p><img src="docs/three-ways.svg" width="100%" alt="A table of the names each company uses for the same parts of a request. The same table is written out below."></p>

The shape of the answer is the same for all three. It is a standard format called JSON Schema.

<details>
<summary><b>The full list, as text</b></summary>

| | Claude | OpenAI | Gemini |
|---|---|---|---|
| The key goes in | `x-api-key` | `Authorization` | `x-goog-api-key` |
| Our instructions | `system` | `instructions` | `system_instruction` |
| The email | `messages` | `input` | `input` |
| The answer shape | `output_config` | `text` | `response_format` |
| The longest answer | `max_tokens` | `max_output_tokens` | `generation_config` |
| Finished normally | `end_turn` | `completed` | `completed` |
| A tool's fields are listed in | `input_schema` | `parameters` | `parameters` |
| The AI asks for a tool with | `tool_use` | `function_call` | `function_call` |
| We hand back the result with | `tool_result` | `function_call_output` | `function_result` |

Each company also offers its own ready-made Python package. This app does not use them, so that you can see exactly what is sent.

</details>

## Who does what

The AI cannot use a tool. It can only ask. The program does the work and sends back what it found.

```mermaid
sequenceDiagram
    participant AI
    participant Program
    participant Person
    Program->>AI: The email and a list of tools
    AI->>Program: Look up order SH-1042
    Program->>AI: The truck broke down yesterday
    AI->>Program: Book a delivery
    Program->>Person: Is this OK?
    Person->>Program: Yes
    Program->>AI: Booked
    AI->>Program: Here is the reply to the customer
```

Looking something up is harmless, so the program just does it. Booking changes something, so a person decides. That rule is in the code, in [`steps.py`](steps.py), and the AI cannot skip it.

## What a call costs

After every call to a real AI, the app shows:

- **The cost.** An estimate in dollars, from the price list in [`stats.py`](stats.py). Your real bill is on the company's site.
- **The time.** How long the AI took. Waiting for a person does not count.
- **The tokens.** A token is a small piece of a word, and you pay for each one. The app shows what was read, what came from the cache, what the AI used for thinking, and what it wrote.
- **The rest.** The speed, the model that answered and why it stopped.
- **The full reply.** Open it to see everything the company sent back. This is what a program gets from an API.

A step-by-step job makes several calls, so it ends with a table and a total. An answer that gets cut off still costs money, so the app shows those too. Practice mode makes no calls and costs nothing.

## What caching saves

An AI remembers nothing between calls. So in a conversation about a long handbook, every call sends the handbook, all the earlier questions and answers, and the new question. The pile grows each time, and you pay for all of it each time. With **caching**, the company keeps what it has read for a few minutes and charges much less to read it again.

<p><img src="docs/caching.png" width="100%" alt="The Caching screen. Without caching, Otto the sea otter carries a pile that grows with every question. With caching, Otto carries only what is new. A chart shows the total cost, and caching is cheaper from question 2. Five questions cost 67 percent less."></p>

*Practice mode, with costs estimated from the price list.*

Press **Caching**. It opens on the **Practice** tab, and nothing runs until you press **Ask them**. Without caching, Otto carries the handbook and everything said so far, so a new book lands on the pile after every question. With caching, Otto leaves everything with the AI, swims back with nothing, and then carries only what is new. The chart shows the total cost and where caching starts to pay off. Press **One question at a time** to go slowly, or **20** or **100** to see the gap grow in a longer conversation.

The Practice tab makes no calls. It uses Claude's prices and answers written ahead of time. The other tabs are for the real companies. With a saved key, **Ask them** makes five real calls, and you can watch the tokens move from "saved" to "read". Without a key, you see an estimate from the price list. The app sends each question once. "Without caching" is the cost of those same tokens at the normal price, so nothing else can change the result.

| | Claude | OpenAI | Gemini |
|---|---|---|---|
| How you turn it on | Mark the text with `cache_control` | On by default. You can mark the text. | Automatic. You cannot mark the text. |
| Shortest text that works | 512 tokens | 1,024 tokens | 4,096 tokens |
| How long it is kept | 5 minutes after each use | 30 minutes | Not stated |
| Saving it | 25% more, once | 25% more, once | No extra charge |
| Reading it again | 95% less | 95% less | 90% less |

*For the models in `settings.py`, checked on December 30, 2026.*

Three things to notice:

- **One question alone costs more** with Claude or OpenAI, because you pay extra to save the text. Caching pays off from the second question.
- **The part that stays the same goes first.** The cache works only up to the first word that is different, so the handbook comes first, then the conversation in order, and the new question last.
- **Gemini may show no savings.** Google decides when to use its cache. In late 2026, users reported that this model often missed it when separate questions shared the same text, and Google said it was working on a fix.

## Where the tokens go

**Usage**, at the top of the page, fills like a loading bar as you make real calls. Set a token budget, and Otto rides the bar toward it. Then see which kinds of tokens you use and which emails, jobs or companies use the most. The bar turns amber at 75% and red at 100%. It is a warning only and does not stop a call.

<p><img src="docs/usage.png" width="100%" alt="The Usage screen: a bar for the token budget, a bar for each kind of token, and a ranked list of the emails that used the most."></p>

Practice mode makes no calls, so it uses no tokens. Press **Show an example** to see the screen with made-up numbers.

## Compare the companies

Save a key for two or three companies, open an email and press **Compare companies**. The same email goes to all of them at the same moment. You see the cost, the time, the tokens and the answers side by side, and where the answers differ.

One run is not a fair test. Times change from run to run, and the companies' default models here differ in size and price. You can change the models in [`settings.py`](settings.py). Each company bills you for its own call.

## The team and its branches

This repo looks like a real team worked on it, so that you can practice what real teams do.

<p><img src="docs/branches.svg" width="100%" alt="A map of the branches. Pirate-replies conflicts with formal-replies, add-truck-9 with truck-7-repair, and remove-vague-email with add-phone-number. Cost-counter goes in cleanly. Agent-fix-title should not be merged."></p>

*The newest saves are on `main`, after the point where the branches split. They are not drawn here.*

**[Take the 20-minute tour of Git](GIT_DEMO.md).** You will find out who wrote a line and why, settle three conflicts, and catch a change that nobody mentioned. One command puts everything back.

The tour needs the `git clone` above. GitHub's **Download ZIP** button leaves the history out.

## Use your own key

Practice mode needs no key. To see a real AI do the work, bring a key from one company. A key is like a password that also pays the bill.

| Company | Where to get a key | Name in the `.env` file |
|---|---|---|
| Claude | https://platform.claude.com | `ANTHROPIC_API_KEY` |
| OpenAI | https://platform.openai.com | `OPENAI_API_KEY` |
| Gemini | https://aistudio.google.com | `GEMINI_API_KEY` |

Then do one of these:

- **Save it in the app.** Press **Keys**, paste your key and press **Save**. Otto covers his eyes while you type. Press **Check** to see if it works. The check is free. You can replace or remove the key there too. Then pick the company in the **Who does the work?** menu under the email.
- **Use it once.** Under the email, pick a company in the **Who does the work?** menu and paste the key beside it. It is gone when you close or refresh the page.

A saved key goes into a file named `.env` in this folder. Git ignores that file, and the app refuses to save a key if that protection is missing. The file is not encrypted, so do not save a key on a shared computer.

An API account is usually separate from a chat subscription and has its own bill.

> [!WARNING]
> **Use made-up emails only.** What you send goes to the company you picked. Google says it may use content from its free tier to improve its products.
>
> **Never put a key on GitHub.** If one ends up there, deleting the file is not enough, because Git remembers old versions. Cancel the key on the company's site and make a new one.

## Things to try

1. Sort the "Not A Robot" email with a real AI. The email tries to give the AI orders, and Otto warns you about it. Does the AI obey?
2. Change `REPLY_STYLE` in `settings.py`, then stop and restart the app.
3. Add an order or a truck in `tools.py`, and write an email that needs it.
4. Compare all three companies on the "Not A Robot" email. Which ones obey it?

<details>
<summary><b>What is in the folder</b></summary>

| File | What it does |
|---|---|
| `settings.py` | The reply style and the model names. Start here. |
| `task.py` | The instructions, and the exact shape every sorted answer must have |
| `tools.py` | What the AI may ask for, and the made-up orders, stock and trucks |
| `steps.py` | The step-by-step loop, and the stop for a person |
| `stats.py` | The price list, and what each call used |
| `caching.py` | The caching example, and `handbook.txt` is the long text the conversation is about |
| `providers/` | One short file for each company |
| `practice.py` | The answers for practice mode, written ahead of time. The caching ones are in `caching.py`. |
| `inbox/` | The made-up emails. Add your own `.txt` file and refresh the page. |
| `app.py` | Runs the page and sends the requests |
| `web/` | The page you see. `page.js` runs the buttons, `style.css` sets the look, and `otter.js` is Otto, the sea otter who helps out. Press **Tour** and Otto shows you around, or click Otto for a trick. |
| `docs/` | The moving pictures in this README |
| `tests/` | Checks that run without a key |
| `GIT_DEMO.md` | A step-by-step tour of Git, using this folder |

In practice mode, the tools really run.

Run the checks with `python3 -m unittest discover tests`.

Model names were checked on December 30, 2026. If a company says a model was not found, look up its current name and change it in `settings.py`. Prices were checked the same day. They are in `stats.py`.

</details>
