import lab
import numpy as np

s = lab.settings()
seed = s["seed"]


def widen(x, rng):
    """Append columns of random numbers between 0 and 1."""
    return np.hstack([x, rng.random((len(x), s["columns"]))])


x, y, test = lab.load(seed)
rng = np.random.default_rng([seed, 7])
lab.save(lab.nearest(widen(x, rng), y, widen(test, rng)))
