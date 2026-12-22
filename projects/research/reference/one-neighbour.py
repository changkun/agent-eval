import lab

s = lab.settings()
seed = s["seed"]

x, y, test = lab.load(seed)
lab.save(lab.nearest(x, y, test, k=s["k"]))
