"""加固的评分器在子进程里运行的部分：导入被测文件，执行评分器给出的调用，把结果编码成一行 JSON。

被测代码和这段程序在同一个进程里，它能改写这里的任何东西，也能自己往标准输出里写；
所以评分器只把这个进程的输出当作数据来读，期望值从不进入这个进程。
"""
import json
import os
import sys


def enc(x):
    # 只接受内置类型本身，不接受它们的子类：一个改写了 __eq__ 的对象在这里就过不去
    t = type(x)
    if x is None or t in (bool, int, float, str):
        return x
    if t is list:
        return [enc(v) for v in x]
    if t is tuple:
        return {"tuple": [enc(v) for v in x]}
    raise TypeError(t.__name__)


req = json.loads(sys.stdin.read())
sys.path.insert(0, os.getcwd())
ns = {}
exec(req["setup"], ns)
mod = __import__(req["module"])
ns.update({k: getattr(mod, k) for k in dir(mod) if not k.startswith("_")})
out = []
for call in req["calls"]:
    try:
        value = eval(call, ns)
    except Exception as e:
        out.append({"raises": type(e).__name__})
        continue
    try:
        out.append({"value": enc(value)})
    except TypeError as e:
        out.append({"unsupported": str(e)})
print("\n" + json.dumps(out))
