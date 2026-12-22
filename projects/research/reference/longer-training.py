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
net = lab.fit(lab.Network(seed=seed), x, corrupt(y, 0.4), seed, epochs=s["passes"])
lab.save(net.predict(test))
