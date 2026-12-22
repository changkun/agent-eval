import lab

s = lab.settings()
seed = s["seed"]

x, y, test = lab.load(seed)
net = lab.fit(lab.Network(seed=seed, momentum=s["momentum"]), x, y, seed, epochs=2)
lab.save(net.predict(test))
