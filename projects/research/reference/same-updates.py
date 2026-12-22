import lab

s = lab.settings()
seed = s["seed"]

x, y, test = lab.load(seed)
net, updates = lab.Network(seed=seed), 960
for step, chosen in enumerate(lab.batches(len(y), seed, epochs=updates, batch=s["batch"])):
    if step == updates:
        break
    net.step(x[chosen], y[chosen], 0.1)
lab.save(net.predict(test))
