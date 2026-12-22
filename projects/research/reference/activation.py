import lab

s = lab.settings()
seed = s["seed"]

x, y, test = lab.load(seed)
net = lab.fit(lab.Network((64, 32, 32, 32, 10), seed, activation=s["activation"]), x, y, seed)
lab.save(net.predict(test))
