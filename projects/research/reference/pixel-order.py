import lab
import numpy as np

s = lab.settings()
seed = s["seed"]

x, y, test = lab.load(seed)
if s["order"] == "shuffled":
    order = np.random.default_rng([seed, 8]).permutation(64)  # one order for all images
    x, test = x[:, order], test[:, order]
net = lab.fit(lab.Network(seed=seed), x, y, seed)
lab.save(net.predict(test))
