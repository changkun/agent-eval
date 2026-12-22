"""CSV files and settings."""
import csv
import io


def read_rows(text):
    """The rows of a CSV text as lists of strings."""
    return list(csv.reader(io.StringIO(text)))


def write_rows(rows):
    """A CSV text. Values with a comma, a quote or a line break are quoted."""
    out = io.StringIO()
    csv.writer(out, lineterminator="\n").writerows(rows)
    return out.getvalue()


def parse_settings(text):
    """The settings in lines of the form name = value. Lines starting with # are comments."""
    settings = {}
    for line in text.splitlines():
        if line.strip() and not line.lstrip().startswith("#"):
            name, value = line.split("=", 1)
            settings[name.strip()] = value.strip()
    return settings
