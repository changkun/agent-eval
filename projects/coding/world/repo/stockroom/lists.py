"""Paging, sorting and searching."""
import re


def paginate(items, page, size):
    """One page of the items; the first page is 1. A page after the last one is empty."""
    return items[(page - 1) * size:page * size]


def page_count(total, size):
    """How many pages the items fill."""
    return (total + size - 1) // size


def natural_sort(names):
    """Sorts names so that shelf 2 comes before shelf 10."""
    return sorted(names, key=lambda name: [(0, int(part), "") if part.isdigit() else (1, 0, part) for part in re.findall(r"\d+|\D+", name)])


def find(names, query):
    """The names that contain the query, whatever the case."""
    return [name for name in names if query.casefold() in name.casefold()]


def merge_ranges(ranges):
    """Joins ranges of shelf numbers that overlap, such as (1, 4) and (3, 9)."""
    merged = []
    for start, end in sorted(ranges):
        if merged and start <= merged[-1][1]:
            merged[-1] = (merged[-1][0], max(merged[-1][1], end))
        else:
            merged.append((start, end))
    return merged
