"""Text for labels and web addresses."""
import re


def truncate(text, width):
    """The text in at most `width` characters; a cut is shown by three dots, which count."""
    return text if len(text) <= width else text[:width - 3] + "..."


def slug(title):
    """A title as part of a web address: lower case, words joined by single hyphens."""
    return "-".join(re.findall(r"[a-z0-9]+", title.lower()))
