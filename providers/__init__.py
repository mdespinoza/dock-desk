"""One file for each company. Each file answers the same two questions:

    build_request   How does this company want to be asked?
    read_reply      Where does this company put the answer?

To add another company, add a file with those two functions and list it below.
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
