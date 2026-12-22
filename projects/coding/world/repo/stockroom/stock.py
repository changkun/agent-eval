"""Stock counts: dictionaries from product code to quantity."""


def reserve(stock, sku, quantity):
    """The stock left after reserving. A ValueError if there is not enough or the quantity is not positive."""
    if quantity <= 0:
        raise ValueError("the quantity must be positive")
    if quantity > stock.get(sku, 0):
        raise ValueError(f"not enough of {sku}")
    return {**stock, sku: stock[sku] - quantity}


def merge_counts(first, second):
    """The sum of two counts. Products in only one of them are kept."""
    return {sku: first.get(sku, 0) + second.get(sku, 0) for sku in sorted({*first, *second})}


def reorder_list(stock, minimum):
    """The products with less than the minimum in stock, including those with none, sorted."""
    return sorted(sku for sku, quantity in stock.items() if quantity < minimum)
