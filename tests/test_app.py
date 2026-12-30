"""Checks that run without a key, the internet or any cost.

Run them with:   python3 -m unittest discover tests
"""
import json
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).parent.parent))
import app
import practice
import task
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


class TaskTests(unittest.TestCase):
    def test_practice_answers_have_the_right_shape(self):
        for name in app.read_inbox():
            with self.subTest(name):
                task.check_answer(practice.answer(name))

    def test_a_wrong_answer_is_refused(self):
        for wrong in ({}, {**ANSWER, "urgent": "yes"}, {**ANSWER, "category": "pizza"}):
            with self.subTest(wrong), self.assertRaises(ValueError):
                task.check_answer(wrong)


if __name__ == "__main__":
    unittest.main()
