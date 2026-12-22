import lab
import numpy as np

s = lab.settings()
seed = s["seed"]


def shift(x, step, axis):
    return np.roll(x.reshape(-1, 8, 8), step, axis).reshape(-1, 64)


x, y, test = lab.load(seed)
passes = 30
if s["shifted_copies"]:
    x = np.concatenate([x] + [shift(x, step, axis) for axis in (1, 2) for step in (1, -1)])
    y, passes = np.tile(y, 5), 6  # five times the images, a fifth of the passes: the same number of updates
net = lab.fit(lab.Network(seed=seed), x, y, seed, epochs=passes)
lab.save(net.predict(shift(test, 1, 2)))
