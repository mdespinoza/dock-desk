"""Checks that run without a key, the internet or any cost.

Run them with:   python3 -m unittest discover tests
"""
import json
import os
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).parent.parent))
import app
import practice
import steps
import task
import tools
from providers import PROVIDERS, NeedsAPerson

ANSWER = {"category": "other", "order_number": "", "urgent": False, "summary": "Hi.", "suggested_reply": "Hello."}
TEXT = json.dumps(ANSWER)

# Small copies of what each company sends back.
REPLIES = {
    "claude": {
        "content": [{"type": "thinking", "thinking": ""}, {"type": "text", "text": TEXT}],
        "stop_reason": "end_turn", "usage": {"input_tokens": 10, "output_tokens": 5}},
    "openai": {
        "status": "completed", "incomplete_details": None,
        "output": [{"type": "reasoning"}, {"type": "message", "content": [{"type": "output_text", "text": TEXT}]}],
        "usage": {"input_tokens": 10, "output_tokens": 5}},
    "gemini": {
        "status": "completed",
        "steps": [{"type": "thought"}, {"type": "model_output", "content": [{"type": "text", "text": TEXT}]}],
        "usage": {"total_input_tokens": 10, "total_output_tokens": 3, "total_thought_tokens": 2}},
}
CUT_OFF = {
    "claude": {"stop_reason": "max_tokens"},
    "openai": {"status": "incomplete", "incomplete_details": {"reason": "max_output_tokens"}},
    "gemini": {"status": "incomplete"},
}


class ProviderTests(unittest.TestCase):
    def test_every_company_gives_the_same_result(self):
        for name in PROVIDERS:
            with self.subTest(name), patch.object(app, "send", return_value=REPLIES[name]):
                result = app.sort_email(name, "fake-key", "", "05_thank_you.txt")
                self.assertEqual(result, {"answer": ANSWER, "tokens_in": 10, "tokens_out": 5})

    def test_a_cut_off_answer_goes_to_a_person(self):
        for name in PROVIDERS:
            with self.subTest(name), patch.object(app, "send", return_value={**REPLIES[name], **CUT_OFF[name]}):
                with self.assertRaises(NeedsAPerson):
                    app.sort_email(name, "fake-key", "", "05_thank_you.txt")

    def test_the_key_is_in_the_headers_and_never_in_the_body(self):
        for name in PROVIDERS:
            with self.subTest(name):
                url, headers, body = app.make_request(name, "fake-key", "", "Hello")
                self.assertIn("fake-key", str(headers))
                self.assertNotIn("fake-key", url + json.dumps(body))


BOOKING = {"order_number": "SH-1042", "item": "bottled water", "quantity": 2, "truck": "Truck 4"}

# What each company sends back when the AI asks for a tool.
ASKS = {
    "claude": {
        "content": [{"type": "thinking", "thinking": ""}, {"type": "tool_use", "id": "a1", "name": "book_delivery", "input": BOOKING}],
        "stop_reason": "tool_use", "usage": {"input_tokens": 10, "output_tokens": 5}},
    "openai": {
        "status": "completed", "usage": {"input_tokens": 10, "output_tokens": 5},
        "output": [{"type": "reasoning"}, {"type": "function_call", "call_id": "a1", "name": "book_delivery", "arguments": json.dumps(BOOKING)}]},
    "gemini": {
        "status": "requires_action", "usage": {"total_input_tokens": 10, "total_output_tokens": 5},
        "steps": [{"type": "thought"}, {"type": "function_call", "id": "a1", "name": "book_delivery", "arguments": BOOKING}]},
}


class StepTests(unittest.TestCase):
    def job(self, name, replies):
        self.sent = []

        def send(url, headers, body):
            self.sent.append(json.loads(json.dumps(body)))
            return replies.pop(0)
        return steps.Job(name, "fake-key", "a-model", "01_late_pallets.txt", "Hello", send)

    def test_every_company_waits_for_a_person_and_then_books(self):
        for name in PROVIDERS:
            with self.subTest(name):
                job = self.job(name, [ASKS[name], REPLIES[name]])
                self.assertEqual(job.next()["state"], "approval")
                with self.assertRaises(ValueError):  # Nobody has decided yet, so nothing may happen.
                    job.next()
                self.assertIn("Booked: 2", job.next(True)["result"])
                last = job.next()
                self.assertEqual((last["state"], last["reply"]), ("done", TEXT))
                self.assertIn("Booked: 2", json.dumps(self.sent[1]))
                self.assertIn("a1", json.dumps(self.sent[1]))

    def test_no_means_no(self):
        for name in PROVIDERS:
            with self.subTest(name), patch.object(tools, "run_tool") as run_tool:
                job = self.job(name, [ASKS[name]])
                job.next()
                self.assertIn("said no", job.next(False)["result"])
                run_tool.assert_not_called()

    def test_a_job_cannot_run_forever(self):
        job = self.job("claude", [ASKS["claude"]] * 20)
        with self.assertRaises(NeedsAPerson):
            for _ in range(40):
                job.next(False)

    def test_a_cut_off_step_runs_no_tool(self):
        for name in PROVIDERS:
            with self.subTest(name), self.assertRaises(NeedsAPerson):
                self.job(name, [{**ASKS[name], **CUT_OFF[name]}]).next()

    def test_the_practice_scripts_work(self):
        for name in practice.SCRIPTS:
            for answer in (True, False):
                with self.subTest(name, answer=answer):
                    job = steps.Job("practice", "", "", name, "", None)
                    step = job.next()
                    while step["state"] != "done":
                        step = job.next(answer if step["state"] == "approval" else None)
                        self.assertNotIn("Not booked", step.get("result", ""))
                    self.assertTrue(step["reply"])

    def test_bad_details_are_refused(self):
        for wrong in ({}, {**BOOKING, "quantity": "2"}, {**BOOKING, "quantity": 500}, {**BOOKING, "extra": 1}):
            with self.subTest(wrong):
                self.assertNotIn("Booked:", tools.run_tool("book_delivery", wrong))


class TaskTests(unittest.TestCase):
    def test_practice_answers_have_the_right_shape(self):
        for name in app.read_inbox():
            with self.subTest(name):
                task.check_answer(practice.answer(name))

    def test_a_wrong_answer_is_refused(self):
        for wrong in ({}, {**ANSWER, "urgent": "yes"}, {**ANSWER, "category": "pizza"}):
            with self.subTest(wrong), self.assertRaises(ValueError):
                task.check_answer(wrong)



class KeyTests(unittest.TestCase):
    """These use an empty folder, so they never touch your real .env file."""

    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.folder = Path(folder.name)
        (self.folder / ".gitignore").write_text(".env\n")
        for change in (patch.object(app, "HERE", self.folder), patch.dict(os.environ)):
            change.start()
            self.addCleanup(change.stop)
        for provider in PROVIDERS.values():
            os.environ.pop(provider.KEY_NAME, None)

    def test_save_replace_and_remove(self):
        (self.folder / ".env").write_text("# my note\nOPENAI_API_KEY=other-key-1\n")
        app.save_key("GEMINI_API_KEY", " first-key-1 \n")
        app.save_key("GEMINI_API_KEY", "second-key-2")
        self.assertEqual(app.saved_key("GEMINI_API_KEY"), "second-key-2")
        app.save_key("GEMINI_API_KEY", "")
        self.assertEqual((self.folder / ".env").read_text(), "# my note\nOPENAI_API_KEY=other-key-1\n")

    def test_the_page_never_gets_the_whole_key(self):
        app.save_key("ANTHROPIC_API_KEY", "a-long-secret-1234")
        self.assertNotIn("secret", json.dumps(app.list_keys()))
        self.assertEqual(app.list_keys()["keys"][0]["ending"], "1234")

    def test_a_bad_key_is_refused(self):
        for wrong in ("two words here", "good-key-1\nOTHER=x", "short", "x" * 501):
            with self.subTest(wrong[:20]), self.assertRaises(ValueError):
                app.save_key("OPENAI_API_KEY", wrong)
        self.assertFalse((self.folder / ".env").exists())

    def test_nothing_is_saved_if_git_would_see_it(self):
        (self.folder / ".gitignore").write_text("__pycache__/\n")
        with self.assertRaises(ValueError):
            app.save_key("OPENAI_API_KEY", "a-long-secret-1234")
        self.assertFalse((self.folder / ".env").exists())


if __name__ == "__main__":
    unittest.main()
