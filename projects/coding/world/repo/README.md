# Stockroom

Helpers for a small warehouse: dates, prices, stock counts, product codes and tables. Python 3.11 or later, standard library only.

```bash
python3 -m unittest        # run all tests
```

| Module | Content |
|---|---|
| `dates` | dates, opening hours, durations |
| `money` | prices and tax |
| `stock` | counts, reservations, reorder lists |
| `codes` | product codes and barcodes |
| `tables` | CSV files and settings |
| `lists` | paging, sorting and searching |
| `text` | text for labels and web addresses |

## Behaviour others rely on

- `lists.paginate` returns an empty list for a page after the last one. The web shop stops loading when it receives an empty page.
- Amounts are `Decimal`, never `float`.
