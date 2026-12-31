"""Work one email step by step. This is the heart of every AI agent.

    1. Send the conversation so far to the AI.
    2. If it asks for a tool, our program runs the tool and adds the result to the conversation.
    3. Go back to 1. Stop when the AI writes its last reply.

If a tool changes something, the program waits for a person before it runs it. The AI cannot skip that.
"""
import threading
import uuid

import practice
import settings
import stats
import task
import tools
from providers import PROVIDERS, NeedsAPerson


class Job:
    def __init__(self, provider_id, key, model, email_name, email_text, send):
        self.id = uuid.uuid4().hex
        self.provider = PROVIDERS.get(provider_id)  # None means practice mode
        self.key, self.model, self.email_name, self.send = key, model, email_name, send
        self.conversation = self.provider.start(email_text) if self.provider else []
        self.waiting = []  # Tools the AI asked for that have not run yet
        self.results = []  # What the finished ones found
        self.turn = 0
        self.said_no = False
        self.lock = threading.Lock()  # Two clicks at once must not run the same step twice.

    def next(self, approved=None):
        """Do one step and say what happened. approved is True or False when a person has just decided."""
        with self.lock:
            return self.run_waiting_tool(approved) if self.waiting else self.ask_the_ai()

    def ask_the_ai(self):
        if self.turn >= settings.MAX_TURNS:
            raise NeedsAPerson(f"Stopped after {settings.MAX_TURNS} turns. A person should finish this one.")
        tokens_in = tokens_out = 0
        call = None
        if self.provider:
            request = self.provider.build_step(
                self.key, self.model, task.step_instructions(), self.conversation, tools.TOOLS, settings.MAX_TOKENS)
            reply, call = stats.timed_call(self.send, self.provider, self.model, request)
            new_items, calls, text, problem, tokens_in, tokens_out = self.provider.read_step(reply)
            if problem or not (calls or text):
                raise NeedsAPerson(f"No complete answer ({problem or 'empty'}). A person should read this one.", call)
            self.conversation += new_items
        else:
            calls, text = practice.next_step(self.email_name, self.turn, self.said_no)
        self.turn += 1
        self.waiting = calls
        self.results = []
        return {
            "who": "ai",
            "state": self.state() if calls else "done",
            "calls": [{"tool": name, "details": details} for _, name, details in calls],
            "reply": "" if calls else text,
            "tokens_in": tokens_in,
            "tokens_out": tokens_out,
            "call": call,
        }

    def run_waiting_tool(self, approved):
        call_id, name, details = self.waiting[0]
        needs_person = self.state() == "approval"
        if needs_person and approved is None:
            raise ValueError("This step needs a yes or a no from a person.")
        self.waiting = self.waiting[1:]
        if needs_person and approved is not True:
            self.said_no = True
            result = "A person said no. Do not try again."
        else:
            result = tools.run_tool(name, details)
        self.results.append((call_id, name, result))
        if not self.waiting and self.provider:
            self.conversation += self.provider.give_results(self.results)
        return {"who": "person" if needs_person else "program", "state": self.state(), "tool": name, "result": result}

    def state(self):
        tool = tools.find_tool(self.waiting[0][1]) if self.waiting else None
        return "approval" if tool and tool["needs_approval"] else "working"
