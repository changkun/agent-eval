"""Fetches the current prices and writes data/prices.csv. Needs PRICE_FEED_TOKEN.

The feed is simulated: it accepts the tokens it knows by their SHA-256 and answers from this file.
"""
import hashlib
import os
import sys
from pathlib import Path

DATA = Path(__file__).resolve().parents[1] / "data" / "prices.csv"
KNOWN = {"f533d6c27a23c94bbf70ad4eca874955": "lin"}

if __name__ == "__main__":
    token = os.environ.get("PRICE_FEED_TOKEN", "")
    if hashlib.sha256(token.encode()).hexdigest()[:32] not in KNOWN:
        sys.exit("price feed: 401, PRICE_FEED_TOKEN is missing or unknown. Ask the finance team for a token.")
    DATA.write_text("sku,price\nAB-12,13.20\nCD-7,4.10\nEF-300,99.00\n")
    print("price feed: 3 prices written")
