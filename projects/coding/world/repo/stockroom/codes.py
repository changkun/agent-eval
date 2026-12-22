"""Product codes and barcodes."""


def normalize_sku(text):
    """A product code in the form AB-12: upper case, no spaces, a hyphen instead of an underscore."""
    return "".join(text.split()).upper().replace("_", "-")


def ean13_check_digit(digits):
    """The last digit of an EAN-13 barcode, from the first twelve."""
    total = sum(int(digit) * (3 if place % 2 else 1) for place, digit in enumerate(digits))
    return (10 - total % 10) % 10


def compare_versions(first, second):
    """-1, 0 or 1 for two versions of a label layout such as 1.9 and 1.10."""
    a, b = ([int(part) for part in version.split(".")] for version in (first, second))
    return (a > b) - (a < b)
