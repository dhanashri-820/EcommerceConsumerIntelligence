# Reproducibility Guide — Ecommerce Consumer Intelligence

## 1. Environment & Verified Software Versions
Tested on Windows with virtual environment `.venv`:
- **Python:** `3.14.7` (also compatible with Python `3.10+` / `3.12`)
- **PyTorch:** `2.13.0+cpu`
- **Transformers:** `5.16.1`
- **scikit-learn:** `1.9.0`
- **SciPy:** `1.18.0`
- **pandas:** `3.0.5` | **NumPy:** `2.5.2` | **Matplotlib:** `3.11.1`

## 2. Deterministic Configuration
All experiment parameters are stored in [`experiment_config.json`](../experiment_config.json):
- `random_seed`: `42`
- `train_test_split`: `test_size = 0.2`, `stratify = true`
- `tfidf`: `ngram_range = [1, 2]`, `max_features = 50000`, `sublinear_tf = true`
- `distilbert`: `max_length = 128`, `epochs = 3`, `batch_size = 16`, `learning_rate = 2e-5`

## 3. Model & Dataset Locations
- **Datasets:** `data/processed/{home_kitchen_balanced.csv, appliances_balanced.csv, sports_outdoors_balanced.csv}`
- **DistilBERT Weights:** `models/sentiment_model/` (`model.safetensors`, `config.json`, `tokenizer.json`, `tokenizer_config.json`)
- **Classical Models:** `models/tfidf_home.joblib`, `models/svm_home.joblib`, `models/logistic_regression_home.joblib`, `models/churn_model.pkl`

## 4. Exact Reproduction Commands (Windows PowerShell)

```powershell
# 1. Install Python dependencies
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt

# 2. Run Cross-Domain Evaluation (within-domain + 6 cross-domain pairs)
.\.venv\Scripts\python.exe src/cross_domain_evaluation.py

# 3. Run ABSA 50-Review Benchmark
.\.venv\Scripts\python.exe src/absa_evaluation.py

# 4. Run Statistical Evaluation (Bootstrap CIs + McNemar's test)
.\.venv\Scripts\python.exe src/statistical_evaluation.py

# 5. Run Automated Test Suite (with backend running on port 8000)
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
```
