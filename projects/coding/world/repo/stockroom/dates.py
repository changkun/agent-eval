"""Dates and durations."""
import re
from datetime import date, timedelta


def parse_date(text):
    """The date written as YYYY-MM-DD. A day that does not exist is a ValueError."""
    year, month, day = (int(part) for part in text.split("-"))
    return date(year, month, day)


def business_days(start, end):
    """How many days from start to end, both included, are Monday to Friday."""
    days = (start + timedelta(days=n) for n in range((end - start).days + 1))
    return sum(day.weekday() < 5 for day in days)


def quarter(day):
    """The quarter of the year, 1 to 4."""
    return (day.month - 1) // 3 + 1


def parse_duration(text):
    """Minutes in a duration such as 45m, 2h or 1h30m."""
    match = re.fullmatch(r"(?:(\d+)h)?(?:(\d+)m)?", text)
    if not text or not match:
        raise ValueError(f"not a duration: {text!r}")
    hours, minutes = (int(part or 0) for part in match.groups())
    return hours * 60 + minutes
