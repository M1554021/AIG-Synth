"""檢查 openabc_data 裡的標籤放在哪裡、長什麼樣子。
用法（在 graph_project 資料夾、PyCharm Terminal 內）:
    python inspect_labels.py
把整段輸出貼回給 Claude 即可。
"""
import os
import pickle
import itertools

ROOT = "openabc_data"


def walk(path, max_files=15):
    for dirpath, dirnames, filenames in os.walk(path):
        depth = dirpath[len(path):].count(os.sep)
        if depth > 3:
            dirnames[:] = []
            continue
        print(f"[{dirpath}]  子資料夾 {len(dirnames)} 個, 檔案 {len(filenames)} 個")
        for fn in filenames[:max_files]:
            size = os.path.getsize(os.path.join(dirpath, fn))
            print(f"    {fn}  ({size} bytes)")
        if len(filenames) > max_files:
            print(f"    ... 還有 {len(filenames) - max_files} 個檔案")


print("=" * 60)
print("1. 資料夾結構")
print("=" * 60)
walk(ROOT)

print()
print("=" * 60)
print("2. synthID2Vec.pickle")
print("=" * 60)
with open(os.path.join(ROOT, "synthID2Vec.pickle"), "rb") as f:
    obj = pickle.load(f)
print("型別:", type(obj))
if isinstance(obj, dict):
    print("key 數量:", len(obj))
    for k, v in itertools.islice(obj.items(), 3):
        print("  ", repr(k)[:80], "->", type(v), getattr(v, "shape", ""))

print()
print("=" * 60)
print("3. design_graphs.pt")
print("=" * 60)
try:
    import torch
    g = torch.load(os.path.join(ROOT, "design_graphs.pt"), weights_only=False)
    print("型別:", type(g))
    if isinstance(g, dict):
        print("key 數量:", len(g))
        for k, v in itertools.islice(g.items(), 2):
            print("  ", k, "->", type(v))
            print("     ", v if not hasattr(v, "keys") else list(v.keys()))
except Exception as e:
    print("讀取失敗:", e)

print()
print("=" * 60)
print("4. 嘗試找標籤檔 (.pt / .csv / .pkl 且檔名含 stat 或 label 或 data)")
print("=" * 60)
for dirpath, _, filenames in os.walk(os.path.join(ROOT, "root")):
    for fn in filenames:
        low = fn.lower()
        if low.endswith((".pt", ".csv", ".pkl", ".pickle")) and any(
            s in low for s in ("stat", "label", "data")
        ):
            print(os.path.join(dirpath, fn))
