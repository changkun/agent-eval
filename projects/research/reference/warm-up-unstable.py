import lab

s = lab.settings()
seed = s["seed"]

x, y, test = lab.load(seed)
net = lab.Network((64, 64, 64, 64, 10), seed, scale=3, momentum=0.9)
for step, chosen in enumerate(lab.batches(len(y), seed), start=1):
    rate = 0.05 * min(1, step / s["warmup"]) if s["warmup"] else 0.05
    net.step(x[chosen], y[chosen], rate)
lab.save(net.predict(test))
