"""Prices. Amounts are Decimal, never float."""
from decimal import ROUND_HALF_UP, Decimal


def parse_amount(text):
    """The amount written with commas between thousands, such as 1,234.50."""
    return Decimal(text.strip().replace(",", ""))


def split_evenly(cents, people):
    """Splits an amount in cents into whole cents. The first shares take the remainder."""
    share, rest = divmod(cents, people)
    return [share + (n < rest) for n in range(people)]


def with_tax(net, percent):
    """The price with tax, rounded to cents; half a cent is rounded up."""
    gross = net * (100 + Decimal(percent)) / 100
    return gross.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
