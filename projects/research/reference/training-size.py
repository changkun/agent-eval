import lab

s = lab.settings()
seed = s["seed"]

x, y, test = lab.load(seed, n=s["images"])
net = lab.fit(lab.Network(seed=seed), x, y, seed)
lab.save(net.predict(test))
