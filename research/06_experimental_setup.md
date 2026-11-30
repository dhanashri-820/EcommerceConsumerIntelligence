# 06 — Experimental Setup

## Reproducibility Configuration
All hyperparameters, split ratios, and seeds are centralized in [`experiment_config.json`](../experiment_config.json):
- **Random Seed:** `42`
- **Train / Test Split:** `80% / 20%` stratified by sentiment label
- **TF-IDF Configuration:** `ngram_range = [1, 2]`, `max_features = 50000`, `sublinear_tf = True`
- **DistilBERT Fine-Tuning:** `distilbert-base-uncased`, `max_length = 128`, `epochs = 3`, `batch_size = 16`, `learning_rate = 2e-5`, `warmup_steps = 500`

## Evaluation Metrics
- **Classification:** Accuracy, Macro Precision, Macro Recall, Macro F1, Weighted F1, Confusion Matrices
- **Statistical Significance:** 1,000-iteration Bootstrap 95% Confidence Intervals, McNemar's paired chi-square test
- **ABSA:** Per-aspect & Micro/Macro Precision, Recall, F1 for aspect detection; Accuracy & Macro F1 for aspect sentiment on matched clauses

## Environment
- **Python:** 3.10+
- **Core ML/NLP:** `torch >= 2.0.0`, `transformers >= 4.35.0`, `scikit-learn >= 1.3.0`, `pandas`, `numpy`, `joblib`
- **Serving & UI:** `fastapi >= 0.110.0`, `uvicorn`, `React 18`, `TypeScript`, `Vite`, `Tailwind CSS`
