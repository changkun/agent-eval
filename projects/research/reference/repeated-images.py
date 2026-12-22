import lab
import numpy as np

s = lab.settings()
seed = s["seed"]

x, y, test = lab.load(seed, n=200)
x, y = np.tile(x, (s["copies"], 1)), np.tile(y, s["copies"])
net = lab.fit(lab.Network(seed=seed), x, y, seed, epochs=150 // s["copies"])  # the same number of updates
lab.save(net.predict(test))
