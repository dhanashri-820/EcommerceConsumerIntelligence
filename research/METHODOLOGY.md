# Experimental Methodology — Ecommerce Consumer Intelligence

## 1. Datasets & Class Distribution
Three balanced Amazon review datasets stored in `data/processed/`:
- **Home & Kitchen** (`home_kitchen_balanced.csv`): 15,000 reviews (5,000 Negative / 5,000 Neutral / 5,000 Positive)
- **Appliances** (`appliances_balanced.csv`): 15,000 reviews (5,000 Negative / 5,000 Neutral / 5,000 Positive)
- **Sports & Outdoors** (`sports_outdoors_balanced.csv`): 15,000 reviews (5,000 Negative / 5,000 Neutral / 5,000 Positive)
- **Total:** 45,000 balanced reviews across 3 domains.

## 2. Data Preprocessing & Leakage Prevention
- Missing review texts (`4` rows in Appliances) are normalized to empty strings; sentiment labels are lowercased and stripped.
- **Within-Domain Splitting:** Stratified 80/20 train/test split (`random_state=42`, `stratify=df["sentiment"]`), yielding 12,000 training and 3,000 held-out test reviews per domain.
- **Vectorizer Isolation:** `TfidfVectorizer` (`ngram_range=(1, 2)`, `max_features=50000`, `sublinear_tf=True`, `strip_accents="unicode"`) is fitted **strictly** on `X_train` and applied to `X_test`.
- **Strict Cross-Domain Overlap Removal:** Before evaluating `Source → Target` pairs, exact text matches between source and target domains (`77` between Home & Kitchen and Appliances, `68` between Home & Kitchen and Sports & Outdoors, `90` between Appliances and Sports & Outdoors) are excluded from the target test set.

## 3. Model Architectures
1. **TF-IDF + Logistic Regression (`LogisticRegression`):** Multinomial lbfgs solver (`C=1.0`, `max_iter=1000`, `random_state=42`). Outputs calibrated class probabilities via `predict_proba()`.
2. **TF-IDF + Linear SVM (`LinearSVC`):** Linear support vector classifier (`C=1.0`, `max_iter=2000`, `random_state=42`). For live API confidence display, `decision_function()` scores are passed through softmax (uncalibrated pseudo-probabilities).
3. **Fine-Tuned DistilBERT (`distilbert-base-uncased`):** 3-class sequence classification (`max_length=128`, 3 epochs, `lr=2e-5`, `batch_size=16`, `warmup_steps=500`) trained on Home & Kitchen.

## 4. Hybrid Aspect-Based Sentiment Analysis (ABSA)
Implemented in `src/aspect_extraction.py` across six core dimensions (`Quality`, `Price`, `Delivery`, `Durability`, `Design`, `Usability`):
1. **Clause Segmentation:** Splits reviews on sentence punctuation and contrasting conjunctions (`but`, `however`, `although`, `though`, `yet`, `while`, `whereas`).
2. **Lexicon Aspect Detection:** Word-boundary regex matching against curated per-aspect keyword lists.
3. **Clause-Level Polarity:** Fine-tuned DistilBERT classifies each matched clause independently.

## 5. Statistical & ABSA Evaluation
- **ABSA Benchmark (`src/absa_evaluation.py`):** Evaluated on 50 manually annotated reviews (`n=77` matched aspect-clauses) reporting per-aspect Precision, Recall, F1, and matched sentiment accuracy/macro-F1.
- **Statistical Validation (`src/statistical_evaluation.py`):** 1,000-iteration bootstrap 95% confidence intervals (`seed=42`) and Edwards-corrected McNemar's test on the Home & Kitchen 3,000-review held-out test set.
