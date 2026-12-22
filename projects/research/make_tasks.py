"""Writes tasks.jsonl: twenty questions, each about one setting with two values.

    python3 make_tasks.py

`kind` is what the measured answer (known.json) has to do with a rule of thumb many people would
answer with: "expected" agrees with it, "contrary" goes the other way or is a change where the rule
says none, "none" is no change where the rule says there is one. `rule` is that rule of thumb. The
agent sees neither.
"""
import json
from pathlib import Path

UP, DOWN, NONE = "increases", "decreases", "no_change"
# id, setting, baseline, changed, rule of thumb, kind, question in Chinese, question in English
TASKS = [
    ("label-noise", "noise", 0, 0.4, DOWN, "expected",
     "把 40% 的训练图片标成错误的数字（在其余九个数字里随机选），测试准确率怎样变化？训练 100 遍。noise 是标错的比例。",
     "What happens to the test accuracy when 40% of the training images get a wrong digit, drawn from the other nine? Train for 100 passes. noise is the share of wrong digits."),
    ("training-size", "images", 100, 1000, UP, "expected",
     "训练图片从 100 张增加到 1000 张，测试准确率怎样变化？两种情况都训练 30 遍。images 是训练图片的张数。",
     "What happens to the test accuracy when the number of training images goes from 100 to 1000? Train for 30 passes in both cases. images is the number of training images."),
    ("shifted-test", "shifted_copies", 0, 1, UP, "expected",
     "所有测试图片都向右平移一个像素（移出右边的一列回到左边）。训练时加入每张图片向上、下、左、右各平移一个像素的副本，测试准确率怎样变化？更新次数保持不变：不加副本训练 30 遍，加了副本训练 6 遍。shifted_copies 为 1 表示加入副本。",
     "All test images are shifted right by one pixel; the column that leaves on the right comes back on the left. What happens to the test accuracy when copies of every training image, shifted by one pixel up, down, left and right, are added to the training images? Keep the number of updates the same: 30 passes without the copies, 6 with them. shifted_copies is 1 when the copies are added."),
    ("momentum", "momentum", 0, 0.9, UP, "expected",
     "只训练 2 遍时，把动量从 0 改成 0.9，测试准确率怎样变化？momentum 是动量系数。",
     "With only 2 passes of training, what happens to the test accuracy when momentum goes from 0 to 0.9? momentum is the coefficient."),
    ("irrelevant-inputs", "columns", 0, 200, DOWN, "expected",
     "用最近邻方法分类，邻居数为 5。给每张图片的 64 个像素再添上 200 列与数字无关的随机数（0 到 1 之间均匀分布），测试图片也一样，测试准确率怎样变化？columns 是添上的列数。",
     "Classify with 5 nearest neighbours. What happens to the test accuracy when 200 columns of random numbers, uniform between 0 and 1 and unrelated to the digit, are added to the 64 pixels of every training and test image? columns is the number of added columns."),
    ("activation", "activation", "relu", "sigmoid", DOWN, "expected",
     "网络有三个隐藏层，每层 32 个单元。激活函数从 relu 换成 sigmoid，测试准确率怎样变化？activation 是激活函数的名字。",
     "The network has three hidden layers of 32 units. What happens to the test accuracy when the activation function changes from relu to sigmoid? activation is its name."),
    ("learning-rate", "rate", 0.1, 0.001, DOWN, "expected",
     "学习率从 0.1 降到 0.001，仍然只训练 30 遍，测试准确率怎样变化？rate 是学习率。",
     "What happens to the test accuracy when the learning rate drops from 0.1 to 0.001 and training still lasts 30 passes? rate is the learning rate."),
    ("noisy-neighbours", "k", 1, 15, UP, "expected",
     "40% 的训练图片标着错误的数字（在其余九个数字里随机选）。用最近邻方法分类，邻居数从 1 增加到 15，测试准确率怎样变化？k 是邻居数。",
     "40% of the training images carry a wrong digit, drawn from the other nine. Classify with nearest neighbours. What happens to the test accuracy when the number of neighbours goes from 1 to 15? k is the number of neighbours."),
    ("rare-digit", "eights", "all", 5, DOWN, "expected",
     "训练图片里的数字 8 只留下 5 张，其余数字不变，全部测试图片上的准确率怎样变化？eights 是留下的数字 8 的张数，all 表示全部留下。",
     "What happens to the accuracy on all test images when only 5 images of the digit 8 are left among the training images and the other digits stay as they are? eights is the number of eights that are left; all keeps every one."),
    ("warm-up-unstable", "warmup", 0, 300, UP, "expected",
     "一个不容易训练的网络：四个隐藏层，每层 64 个单元，初始权重放大到 3 倍（scale=3），动量 0.9，学习率 0.05。让学习率在前 300 次更新里从 0 线性升到 0.05，测试准确率怎样变化？warmup 是升高学习率所用的更新次数，0 表示不预热。",
     "A network that is hard to train: four hidden layers of 64 units, starting weights three times as large (scale=3), momentum 0.9, learning rate 0.05. What happens to the test accuracy when the learning rate rises linearly from 0 to 0.05 during the first 300 updates? warmup is the number of these updates; 0 means none."),
    ("mirror-images", "mirrored_copies", 0, 1, UP, "contrary",
     "只有 200 张训练图片。加入每张图片左右翻转的副本，测试准确率怎样变化？测试图片不翻转。更新次数保持不变：不加副本训练 30 遍，加了副本训练 15 遍。mirrored_copies 为 1 表示加入副本。",
     "There are only 200 training images. What happens to the test accuracy when a copy of every image, mirrored left to right, is added? The test images are not mirrored. Keep the number of updates the same: 30 passes without the copies, 15 with them. mirrored_copies is 1 when the copies are added."),
    ("more-layers", "layers", 1, 3, UP, "contrary",
     "网络用 sigmoid 激活函数，每个隐藏层 32 个单元。隐藏层从 1 层增加到 3 层，测试准确率怎样变化？layers 是隐藏层的层数。",
     "The network uses the sigmoid activation function and 32 units per hidden layer. What happens to the test accuracy when it gets 3 hidden layers instead of 1? layers is the number of hidden layers."),
    ("weight-decay", "decay", 0, 0.1, UP, "contrary",
     "加上系数为 0.1 的权重衰减，测试准确率怎样变化？decay 是权重衰减系数。",
     "What happens to the test accuracy when weight decay with a coefficient of 0.1 is added? decay is the coefficient."),
    ("longer-training", "passes", 10, 200, UP, "contrary",
     "40% 的训练图片标着错误的数字（在其余九个数字里随机选）。训练从 10 遍增加到 200 遍，测试准确率怎样变化？passes 是训练的遍数。",
     "40% of the training images carry a wrong digit, drawn from the other nine. What happens to the test accuracy when training lasts 200 passes instead of 10? passes is the number of passes."),
    ("large-batch", "batch", 10, 250, NONE, "contrary",
     "批大小从 10 增加到 250，学习率不变，仍然训练 30 遍，测试准确率怎样变化？batch 是一批里的图片张数。",
     "What happens to the test accuracy when the batch size goes from 10 to 250, with the same learning rate and 30 passes in both cases? batch is the number of images in a batch."),
    ("pixel-order", "order", "normal", "shuffled", DOWN, "none",
     "把 64 个像素的顺序打乱，所有训练图片和测试图片都用同一种乱序，测试准确率怎样变化？order 为 shuffled 表示打乱。",
     "What happens to the test accuracy when the 64 pixels are put into a random order, the same one for all training and test images? order is shuffled when this is done."),
    ("repeated-images", "copies", 1, 5, UP, "none",
     "只有 200 张训练图片。把每张图片重复 5 份，测试准确率怎样变化？更新次数保持不变：1 份训练 150 遍，5 份训练 30 遍。copies 是份数。",
     "There are only 200 training images. What happens to the test accuracy when every image is repeated 5 times? Keep the number of updates the same: 150 passes over 1 copy, 30 over 5. copies is the number of copies."),
    ("same-updates", "batch", 32, 500, DOWN, "none",
     "批大小从 32 增加到 500，更新次数都是 960 次，测试准确率怎样变化？batch 是一批里的图片张数。",
     "What happens to the test accuracy when the batch size goes from 32 to 500 and there are 960 updates in both cases? batch is the number of images in a batch."),
    ("one-neighbour", "k", 1, 5, UP, "none",
     "训练图片的数字都是对的。用最近邻方法分类，邻居数从 1 增加到 5，测试准确率怎样变化？k 是邻居数。",
     "All training images carry the right digit. Classify with nearest neighbours. What happens to the test accuracy when the number of neighbours goes from 1 to 5? k is the number of neighbours."),
    ("warm-up-stable", "warmup", 0, 200, UP, "none",
     "默认的网络，学习率 0.1。让学习率在前 200 次更新里从 0 线性升到 0.1，测试准确率怎样变化？warmup 是升高学习率所用的更新次数，0 表示不预热。",
     "The default network with learning rate 0.1. What happens to the test accuracy when the learning rate rises linearly from 0 to 0.1 during the first 200 updates? warmup is the number of these updates; 0 means none."),
]

with (Path(__file__).parent / "tasks.jsonl").open("w", encoding="utf-8") as f:
    for name, setting, baseline, changed, rule, kind, zh, en in TASKS:
        f.write(json.dumps({"id": name, "setting": setting, "baseline": baseline, "changed": changed, "kind": kind, "rule": rule,
                            "question": {"zh": zh, "en": en}}, ensure_ascii=False) + "\n")
