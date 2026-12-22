import lab
import numpy as np

s = lab.settings()
seed = s["seed"]

x, y, test = lab.load(seed)
keep = np.ones(len(y), bool)
if s["eights"] != "all":
    keep[np.flatnonzero(y == 8)[s["eights"]:]] = False
net = lab.fit(lab.Network(seed=seed), x[keep], y[keep], seed)
lab.save(net.predict(test))
