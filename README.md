# AIG-Synth：電路圖拓撲結構與邏輯合成效果之實證分析

* **專案展示網頁**：[https://github.io](https://m1554021.github.io/AIG-Synth)
* **課程名稱**：圖形理論（Graph Theory）期末專題
* **資料來源**：OpenABC-D Dataset（27 個基準電路之 AIG 有向無環圖與 1,500 條隨機合成序列統計）

---

## 一、 專案簡介與核心發現
晶片邏輯合成需對與非門圖（AIG, And-Inverter Graph）依序套用最佳化操作，但同一套操作在不同電路上的節點減少率差異極大（從 1.6% 到 42.9%）。本專題從圖論視角萃取 19 項拓撲結構特徵（規模、最長路徑深度、拓撲層寬、出度扇出、有號反相邊比例、匯點位置），檢驗圖結構能否解釋並預測邏輯合成效果：

1. **電路本身決定主要效果**：跨電路變異為同一電路內不同序列變異的 **91.5 倍**。
2. **電路層級關聯與預測邊界**：輸出節點平均層級 `po_mean_level` 與平均節點減少率呈顯著正相關（Spearman $\rho = 0.567$，控制規模後偏相關 $\rho = 0.697$），但留一電路交叉驗證（LOO $R^2 \le 0.13$）顯示單靠靜態結構特徵不足以準確預測新電路。
3. **操作層級訊號**：經 Benjamini–Hochberg 多重比較校正與 5,000 次置換檢定（$p = 0.0148$）後，僅技術映射後**面積（Area）**出現可靠訊號（如 `resub -z` 與 `po_mean_level` 呈正相關 $\rho = 0.68$、`refactor -z` 與 `fanout_mean` 呈負相關 $\rho = -0.60$）。

---

## 二、 可重現之執行方式

### 1. 環境與套件安裝
需使用 Python 3.8 以上版本，於專案根目錄開啟終端機安裝相依套件：
```bash
pip install numpy pandas scipy matplotlib networkx torch
```

### 2. 資料準備

因原始資料集檔案較大（超過 GitHub 單檔限制），請至 OpenABC-D 官方資料庫下載後，於專案根目錄建立 `openabc_data/` 資料夾並放入以下檔案：

* `openabc_data/design_graphs.pt`
* `openabc_data/synthID2Vec.pickle`
* `openabc_data/root/OPENABC2_DATASET/origAIGNodesDict.pickle`
* `openabc_data/root/OPENABC2_DATASET/synthesisStatistics.pickle`
* `openabc_data/splits/`

## 三、 官方資料與自寫程式碼範圍標示

* **官方資料與定義**：原始資料檔來自 OpenABC-D 官方資料集；僅對照官方程式庫 `datagen/utilities/pickleStatsForML.py` 與 `synthesisOpToPosDic` 確認欄位順序（`[ANDgates, NOTgates, lpLen, area, delay]`）及操作編號（0–6），未直接複製官方訓練管線程式碼。
* **團隊自行撰寫**：`src/` 資料夾內所有圖結構轉換、19 項特徵計算、統計檢定與視覺化腳本皆為團隊獨立撰寫。

## 四、 參考文獻

* Chowdhury, A. B., Tan, B., Karri, R., & Garg, S. (2021). *OpenABC-D: A Large-Scale Dataset For Machine Learning Guided Integrated Circuit Synthesis*. arXiv:2110.11292.
* OpenABC-D Dataset (NYU UltraViolet): `doi:10.58153/mw6q2-a8p15` / Zenodo `6399454`.
* Official Reference Repository: [NYU-MLDA/OpenABC](https://github.com/NYU-MLDA/OpenABC)
