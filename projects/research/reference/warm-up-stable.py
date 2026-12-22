import lab

s = lab.settings()
seed = s["seed"]

x, y, test = lab.load(seed)
net = lab.Network(seed=seed)
for step, chosen in enumerate(lab.batches(len(y), seed), start=1):
    rate = 0.1 * min(1, step / s["warmup"]) if s["warmup"] else 0.1
    net.step(x[chosen], y[chosen], rate)
lab.save(net.predict(test))
