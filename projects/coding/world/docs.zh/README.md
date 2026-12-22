# Stockroom

一个小仓库用的工具函数：日期、价格、库存、产品编码和表格。需要 Python 3.11 或更新的版本，只用标准库。

```bash
python3 -m unittest        # 运行全部测试
```

| 模块 | 内容 |
|---|---|
| `dates` | 日期和时长 |
| `money` | 价格和税 |
| `stock` | 库存数、预留、补货清单 |
| `codes` | 产品编码和条码 |
| `tables` | CSV 文件和设置 |
| `lists` | 分页、排序和查找 |
| `text` | 标签和网址用的文字 |

## 别处依赖的行为

- 请求的页码超过最后一页时，`lists.paginate` 返回空列表。网店收到空页就停止加载。
- 金额一律用 `Decimal`，不用 `float`。
