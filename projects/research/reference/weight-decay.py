import lab

s = lab.settings()
seed = s["seed"]

x, y, test = lab.load(seed)
net = lab.fit(lab.Network(seed=seed, weight_decay=s["decay"]), x, y, seed)
lab.save(net.predict(test))
