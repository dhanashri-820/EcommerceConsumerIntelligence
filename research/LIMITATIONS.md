# Limitations & Future Scope — Ecommerce Consumer Intelligence

## 1. Honest System & Research Limitations
1. **Single-Domain Trained Artifacts for Live Serving:**
   - The `models/` directory contains trained weights for **Home & Kitchen** (`*_home.joblib` and `models/sentiment_model/`). When `Appliances` or `Sports & Outdoors` is selected in the Live Predictor, the API explicitly warns the user that Home & Kitchen trained models are being used.
2. **Lexicon-Based Aspect Detection in ABSA:**
   - `src/aspect_extraction.py` detects aspects via curated keyword regex matching rather than learned span/sequence labeling. Consequently, implicit aspect references (e.g., praising ease of use without matching keywords) lower recall (`Usability` recall = `0.6842` in the 50-review benchmark).
   - Clause sentiment Macro F1 (`0.6308`) is lower than overall accuracy (`0.9221`) due to lower recall/precision on rare `neutral` aspect clauses in the 50-review sample.
3. **Small ABSA Benchmark Size:**
   - The manually annotated ABSA benchmark contains 50 curated reviews (`77` aspect-sentiment pairs). Larger multi-annotator corpora (500+ reviews with inter-annotator agreement $\kappa$) are needed for tighter confidence bounds.
4. **Uncalibrated SVM & Transformer Confidence:**
   - `LinearSVC` does not natively emit calibrated probabilities; `SentimentPredictor` applies softmax to raw decision margins (`uncalibrated_decision_softmax`), and DistilBERT outputs uncalibrated `softmax(logits)`. Only Logistic Regression (`predict_proba`) provides natively calibrated log-loss probabilities.
5. **Environment-Specific Sandbox DLL Policy:**
   - On Windows hosts with strict Application Control inside restricted sandboxes, `scikit-learn`'s compiled `_loss` extension may be blocked when loading `logistic_regression_home.joblib`. Outside the restricted sandbox (`.venv`), all three models load cleanly.

## 2. Future Scope
1. Train and persist domain-specific `Appliances` and `Sports & Outdoors` models for live serving.
2. Apply Platt scaling (`CalibratedClassifierCV`) to Linear SVM and temperature scaling to DistilBERT logits.
3. Upgrade ABSA aspect detection from keyword matching to a fine-tuned token/span-classification model trained on SemEval/Amazon aspect corpora.
4. Complete and archive full ablation (`src/ablation_study.py`) and error analysis (`src/error_analysis.py`) runs if not yet executed.
