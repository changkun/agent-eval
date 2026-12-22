import lab
import numpy as np

s = lab.settings()
seed = s["seed"]

x, y, test = lab.load(seed, n=200)
passes = 30
if s["mirrored_copies"]:
    mirrored = x.reshape(-1, 8, 8)[:, :, ::-1].reshape(-1, 64)
    x, y, passes = np.concatenate([x, mirrored]), np.tile(y, 2), 15  # the same number of updates
net = lab.fit(lab.Network(seed=seed), x, y, seed, epochs=passes)
lab.save(net.predict(test))
