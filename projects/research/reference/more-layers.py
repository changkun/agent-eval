import lab

s = lab.settings()
seed = s["seed"]

x, y, test = lab.load(seed)
net = lab.Network((64, *[32] * s["layers"], 10), seed, activation="sigmoid")
lab.save(lab.fit(net, x, y, seed).predict(test))
