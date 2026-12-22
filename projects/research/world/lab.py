"""Helpers for an experiment program. A program reads its settings, trains something, and saves
one predicted digit for each test image:

    import lab
    s = lab.settings()                         # for example {"seed": 1, "noise": 0.4}
    x, y, test = lab.load(s["seed"])           # 1000 training images, their digits, the test images
    net = lab.fit(lab.Network(seed=s["seed"]), x, y, seed=s["seed"])
    lab.save(net.predict(test))

The digits of the test images are not in here. The environment holds them and computes the
accuracy from the saved predictions after the program has ended.
"""
import json
from pathlib import Path

import numpy as np

HERE = Path(__file__).parent
SIZES = (64, 32, 10)  # the default network: 64 pixels, one hidden layer of 32 units, 10 digits


def settings():
    return json.loads(Path("settings.json").read_text())


def load(seed, n=1000):
    """`n` of the 1200 training images, drawn by the seed. Pixels run from 0 to 1."""
    data = np.load(HERE / "digits.npz")
    chosen = np.random.default_rng([seed, 1]).permutation(len(data["train_y"]))[:n]
    return data["train_x"][chosen] / 16.0, data["train_y"][chosen].astype(int), data["test_x"] / 16.0


def save(predictions):
    Path("predictions.json").write_text(json.dumps([int(p) for p in predictions]))


class Network:
    """A fully connected network with softmax output, trained by stochastic gradient descent."""

    def __init__(self, sizes=SIZES, seed=0, activation="relu", scale=1.0, momentum=0.0, weight_decay=0.0, dropout=0.0):
        self.rng = np.random.default_rng([seed, 2])
        gain = scale * (np.sqrt(2) if activation == "relu" else 1.0)
        self.w = [self.rng.normal(0, gain / np.sqrt(a), (a, b)) for a, b in zip(sizes, sizes[1:])]
        self.b = [np.zeros(b) for b in sizes[1:]]
        self.v = [np.zeros_like(p) for p in self.w + self.b]
        self.activation, self.momentum, self.weight_decay, self.dropout = activation, momentum, weight_decay, dropout

    def _forward(self, x, training=False):
        layers = [x]
        for w, b in zip(self.w[:-1], self.b):
            z = layers[-1] @ w + b
            h = np.maximum(z, 0) if self.activation == "relu" else 1 / (1 + np.exp(-np.clip(z, -50, 50)))
            if training and self.dropout:
                h = h * (self.rng.random(h.shape) >= self.dropout) / (1 - self.dropout)
            layers.append(h)
        z = layers[-1] @ self.w[-1] + self.b[-1]
        e = np.exp(z - z.max(axis=1, keepdims=True))
        return layers, e / e.sum(axis=1, keepdims=True)

    def step(self, x, y, lr):
        """One update on one batch."""
        with np.errstate(all="ignore"):  # a network that diverges ends in nan and predicts 0
            layers, p = self._forward(x, training=True)
            delta = p.copy()
            delta[np.arange(len(y)), y] -= 1
            delta /= len(y)
            gw, gb = [], []
            for i in reversed(range(len(self.w))):
                gw.insert(0, layers[i].T @ delta + self.weight_decay * self.w[i])
                gb.insert(0, delta.sum(axis=0))
                if i:
                    h = layers[i]
                    delta = (delta @ self.w[i].T) * ((h > 0) if self.activation == "relu" else h * (1 - h))
            for param, v, g in zip(self.w + self.b, self.v, gw + gb):
                v *= self.momentum
                v += g
                param -= lr * v

    def probabilities(self, x):
        with np.errstate(all="ignore"):
            return np.nan_to_num(self._forward(x)[1])

    def predict(self, x):
        return self.probabilities(x).argmax(axis=1)


def batches(n, seed, epochs=30, batch=32):
    """The indices of each batch, reshuffled for every pass over the data."""
    rng = np.random.default_rng([seed, 3])
    for _ in range(epochs):
        order = rng.permutation(n)
        for start in range(0, n, batch):
            yield order[start:start + batch]


def fit(net, x, y, seed, epochs=30, batch=32, lr=0.1):
    """The default training: 30 passes, batches of 32, learning rate 0.1."""
    for chosen in batches(len(y), seed, epochs, batch):
        net.step(x[chosen], y[chosen], lr)
    return net


def nearest(x, y, test, k=5):
    """k nearest neighbours: the most common digit among the k closest training images."""
    distance = (test ** 2).sum(1)[:, None] - 2 * test @ x.T + (x ** 2).sum(1)
    closest = np.argsort(distance, axis=1, kind="stable")[:, :k]
    return np.array([np.bincount(y[c], minlength=10).argmax() for c in closest])
