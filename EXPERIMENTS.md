# Experiment Tracker — EcommerceConsumerIntelligence

> Reproducibility configuration is in [`experiment_config.json`](experiment_config.json).  
> All experiments use **random_seed = 42** and **test_size = 0.2** with stratified splits.

---

## Experiment Checklist

| # | Experiment | Status | Command | Output Location |
|---|-----------|--------|---------|-----------------|
| 1 | Within-domain model comparison | ✅ Completed | `python src/model_comparison.py` | `outputs/model_comparison/` |
| 2 | DistilBERT fine-tuning | ✅ Completed | `python src/train_distilbert.py` | `models/sentiment_model/` |
| 3 | ABSA keyword extraction | ✅ Completed | `python src/aspect_extraction.py` | `outputs/absa/` |
| 4 | Cross-domain evaluation | ✅ Completed | `python src/cross_domain_evaluation.py` | `outputs/cross_domain/` |
| 5 | Ablation study | ⬜ Pending | `python src/ablation_study.py` | `outputs/ablation/` |
| 6 | Statistical evaluation | ✅ Completed | `python src/statistical_evaluation.py` | `outputs/statistical/` |
| 7 | Error analysis | ⬜ Pending | `python src/error_analysis.py` | `outputs/error_analysis/` |
| 8 | ABSA evaluation | ✅ Completed | `python src/absa_evaluation.py` | `outputs/absa_evaluation/` |

---

## How to Run Each Experiment

### 1. Within-Domain Model Comparison ✅

Trains SVM, Logistic Regression, and DistilBERT on each domain and compares accuracy, precision, recall, and F1.

```bash
python src/model_comparison.py
```

**Expected outputs:** `outputs/model_comparison/` — CSV tables and bar charts.

---

### 2. DistilBERT Fine-Tuning ✅

Fine-tunes `distilbert-base-uncased` for 3-class sentiment classification (negative / neutral / positive).

```bash
python src/train_distilbert.py
```

**Expected outputs:** `models/sentiment_model/` — saved model, tokenizer, and config.

---

### 3. ABSA Keyword Extraction ✅

Extracts aspect-level sentiment (Quality, Price, Delivery, Durability, Design, Usability) from reviews.

```bash
python src/aspect_extraction.py
```

**Expected outputs:** `outputs/absa/aspect_sentiment_results.csv`, `outputs/absa/aspect_summary.csv`.

---

### 4. Cross-Domain Evaluation ⬜

Trains on one domain and evaluates on the other two to measure generalisability.

```bash
python src/cross_domain_evaluation.py
```

**Expected outputs:** `outputs/cross_domain/` — per-domain accuracy matrices and heatmaps.

---

### 5. Ablation Study ⬜

Systematically removes features (TF-IDF n-gram range, max_features, etc.) to quantify each component's contribution.

```bash
python src/ablation_study.py
```

**Expected outputs:** `outputs/ablation/` — ablation result tables and delta charts.

---

### 6. Statistical Evaluation ⬜

Runs bootstrap confidence intervals and paired t-tests across model comparisons.

```bash
python src/statistical_evaluation.py
```

**Expected outputs:** `outputs/statistical/` — confidence interval plots and p-value tables.

---

### 7. Error Analysis ⬜

Analyses misclassified examples to identify systematic failure patterns (sarcasm, mixed sentiment, short reviews).

```bash
python src/error_analysis.py
```

**Expected outputs:** `outputs/error_analysis/` — confusion matrices, error category breakdowns.

---

### 8. ABSA Evaluation ⬜

Evaluates aspect extraction accuracy against a small manually-labelled gold set.

```bash
python src/absa_evaluation.py
```

**Expected outputs:** `outputs/absa_evaluation/` — aspect-level precision/recall/F1 tables.

---

## Running All Pending Experiments

```bash
python src/cross_domain_evaluation.py
python src/ablation_study.py
python src/statistical_evaluation.py
python src/error_analysis.py
python src/absa_evaluation.py
```

## Running Tests

```bash
# Unit tests (no server required)
python -m pytest tests/test_model_loading.py tests/test_predictions.py -v

# API endpoint tests (requires backend on port 8000)
uvicorn src.main:app --host 127.0.0.1 --port 8000 &
python -m pytest tests/test_api_endpoints.py -v
```
