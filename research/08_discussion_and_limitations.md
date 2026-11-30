# 08 — Discussion and Limitations

## Key Strengths
1. **Unified Multi-Model Serving:** Comparing classical TF-IDF linear models alongside DistilBERT in real time exposes model agreement/disagreement and confidence calibration directly to users.
2. **Interpretable Hybrid ABSA:** Splitting reviews on contrasting conjunctions (`but`, `however`, `although`) before running DistilBERT prevents overall positive/negative bleed across clauses.
3. **Reproducible Experimentation:** Centralized configuration (`experiment_config.json`), deterministic seeds (`42`), and automated test suites (`tests/`) enforce research hygiene.

## Current Limitations
1. **Lexicon-Based Aspect Detection:** `src/aspect_extraction.py` relies on curated keyword lists rather than learned sequence labeling. Implicit aspect mentions (e.g., *"took forever to arrive"* without the word *delivery/shipping*) can be missed (false negatives).
2. **Environment-Specific Logistic Regression Block:** On Windows hosts with strict Application Control policies, scikit-learn's compiled `_loss` extension may fail to load `logistic_regression_home.joblib`. The inference pipeline degrades gracefully to DistilBERT + Linear SVM.
3. **CPU Inference Latency for Full Cross-Domain DistilBERT:** Running full 3x3 cross-domain fine-tuning of DistilBERT on CPU is time-intensive; classical cross-domain evaluation runs rapidly on CPU, while transformer cross-domain runs benefit from GPU acceleration.
4. **ABSA Benchmark Size:** The manually annotated ABSA evaluation set contains 50 curated examples; expanding to 500+ multi-annotator reviews would further tighten confidence bounds.
