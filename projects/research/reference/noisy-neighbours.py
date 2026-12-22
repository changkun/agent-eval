import lab
import numpy as np

s = lab.settings()
seed = s["seed"]


def corrupt(y, share):
    """Give this share of the training images a wrong digit."""
    rng = np.random.default_rng([seed, 9])
    y, wrong = y.copy(), rng.random(len(y)) < share
    y[wrong] = (y[wrong] + rng.integers(1, 10, wrong.sum())) % 10
    return y


x, y, test = lab.load(seed)
lab.save(lab.nearest(x, corrupt(y, 0.4), test, k=s["k"]))
