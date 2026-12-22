"""Writes world/digits.npz and labels.json from digits.csv.gz of the scikit-learn package.

    python3 make_data.py <digits.csv.gz>

The first 1200 images become training images, the other 597 the test images. The digits of the
test images go to labels.json, which stays outside the sandbox.
"""
import gzip
import json
import sys
from pathlib import Path

import numpy as np

HERE = Path(__file__).parent
TRAINING = 1200

rows = np.loadtxt(gzip.open(sys.argv[1]), delimiter=",", dtype=np.uint8)
x, y = rows[:, :64], rows[:, 64]
np.savez_compressed(HERE / "world" / "digits.npz", train_x=x[:TRAINING], train_y=y[:TRAINING], test_x=x[TRAINING:])
(HERE / "labels.json").write_text(json.dumps(y[TRAINING:].tolist()) + "\n")
