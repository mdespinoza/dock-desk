"""One file for each company. Each file answers the same questions.

For one question and one answer:
    build_request   How does this company want to be asked?
    read_reply      Where does this company put the answer?
    read_usage      How does it count the tokens we pay for?

For a long text and a conversation about it:
    build_question  How do we send what was said so far, and turn on caching?

For work that takes several steps:
    start           How does a conversation begin?
    build_step      How do we send the conversation so far, and the list of tools?
    read_step       Did the AI ask for a tool, or is it finished?
    give_results    How do we hand back what a tool found?

To add another company, add a file with those functions and list it below.
"""
from . import claude
from . import openai
from . import gemini

PROVIDERS = {
    "claude": claude,
    "openai": openai,
    "gemini": gemini,
}


class NeedsAPerson(Exception):
    """The AI did not give a complete answer, so a person should look at this email."""

    def __init__(self, message, call=None):
        super().__init__(message)
        self.call = call  # What the call used. You usually pay for it even when the answer is no good.
