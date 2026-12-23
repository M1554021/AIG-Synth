import pickle
from pathlib import Path

import numpy as np
import pandas as pd

root = Path(r"C:\Users\User\Desktop\graph_project\openabc_data")
orig = pickle.load(open(root / "root/OPENABC2_DATASET/origAIGNodesDict.pickle", "rb"))
stats = pickle.load(open(root / "root/OPENABC2_DATASET/synthesisStatistics.pickle", "rb"))

# 1. synthesisStatistics 的內部結構
d = "ac97_ctrl"
v = stats[d]
print("stats[%s]: 外層長度" % d, len(v))
for i, part in enumerate(v):
    arr = np.asarray(part)
    print(f"  part {i}: shape={arr.shape}, 前5個={arr.ravel()[:5].tolist()}")

# 2. splits 的列和 synthesisStatistics 怎麼對起來
df = pd.read_csv(root / "splits/set1/train.csv")
sub = df[df.design == d].head(3)
print("\nsplits 範例列:\n", sub.to_string())
for _, r in sub.iterrows():
    print("  syn_id", r.syn_id, "and_count", r.and_count,
          "-> stats part0[syn_id] =", np.asarray(v[0])[int(r.syn_id)])

# 3. label 的性質
print("\n原始 AND 數:", orig.get(d))
g = df[df.design == d]
print("該電路 label: mean=%.3f std=%.3f min=%.3f max=%.3f" %
      (g.label.mean(), g.label.std(), g.label.min(), g.label.max()))
print("該電路 and_count: mean=%.1f std=%.1f" % (g.and_count.mean(), g.and_count.std()))
print("label 與 and_count 相關係數:", round(g.label.corr(g.and_count), 4))
print("\n全部電路 label 平均/標準差:")
print(df.groupby("design").label.agg(["count", "mean", "std"]).round(3).to_string())