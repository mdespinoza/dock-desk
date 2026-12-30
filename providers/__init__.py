"""One file for each company. Each file answers the same questions.

For one question and one answer:
    build_request   How does this company want to be asked?
    read_reply      Where does this company put the answer?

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
