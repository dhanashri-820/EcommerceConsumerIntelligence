# 07 — Results and Comparison

> **Research Integrity Notice:** Completed & verified results are strictly separated from pending experimental runs. No metrics are fabricated.

## 1. Completed & Verified Evaluations

### A. Within-Domain Sentiment Classification & ABSA Pipeline
- **Trained Artifacts Verified:**
  - `models/sentiment_model/` (Fine-tuned DistilBERT safetensors + tokenizer)
  - `models/svm_home.joblib` + `models/tfidf_home.joblib` (TF-IDF + Linear SVM)
  - `models/logistic_regression_home.joblib` (present on disk; see Limitations regarding Windows Application Control DLL blocking `_loss`)
- **Live Serving Latency:**
  - Cold start (model load): ~12.6 s
  - Warm multi-model + ABSA inference: ~97 ms

### B. ABSA Benchmark Evaluation (`src/absa_evaluation.py`)
Evaluated on 50 manually annotated reviews covering 6 aspects (`Quality`, `Price`, `Delivery`, `Durability`, `Design`, `Usability`). Saved to `outputs/absa_evaluation/absa_eval_metrics.json` and `outputs/absa_evaluation/absa_per_aspect_report.csv`:
- **Aspect Detection (Micro):** Precision = `0.9277`, Recall = `0.9059`, F1 = `0.9167`
- **Aspect Detection (Macro F1):** `0.9198`
- **Aspect Sentiment (n=77 matched pairs):** Accuracy = `0.9221`, Macro F1 = `0.6308`
- **Per-Aspect Detection F1:** Durability `1.0000`, Design `0.9565`, Quality `0.9444`, Delivery `0.9167`, Price `0.8889`, Usability `0.8125`

## 2. Pending Research Experiments (Scripts Implemented, Execution Pending)

All experiment scripts are implemented and syntax-verified, ready to execute against the 45K dataset:

| Experiment | Script | Output Path | Status |
|---|---|---|---|
| Cross-Domain Evaluation (3x3 matrix) | `src/cross_domain_evaluation.py` | `outputs/cross_domain/` | Implemented / Pending full run |
| Ablation Study (TF-IDF & classifiers) | `src/ablation_study.py` | `outputs/ablation/` | Implemented / Pending full run |
| Statistical Evaluation (Bootstrap + McNemar) | `src/statistical_evaluation.py` | `outputs/statistical/` | Implemented / Pending full run |
| Linguistic Error Analysis | `src/error_analysis.py` | `outputs/error_analysis/` | Implemented / Pending full run |

See [`EXPERIMENTS.md`](../EXPERIMENTS.md) for exact commands to run each experiment.
