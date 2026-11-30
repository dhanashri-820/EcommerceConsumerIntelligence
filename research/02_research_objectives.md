# 02 — Research Objectives

1. **Multi-Model Sentiment Classification:** Benchmark classical linear baselines (TF-IDF + Logistic Regression, TF-IDF + Linear SVM) against a fine-tuned transformer (`distilbert-base-uncased`) on balanced 3-class e-commerce review datasets (Negative, Neutral, Positive).
2. **Cross-Domain Generalization Analysis:** Quantify in-domain versus out-of-domain performance across three Amazon product categories (`Home & Kitchen`, `Appliances`, `Sports & Outdoors`) using `src/cross_domain_evaluation.py`.
3. **Ablation & Sensitivity Studies:** Measure the impact of TF-IDF n-gram ranges (unigram vs. unigram+bigram), classifier choice, and preprocessing variations using `src/ablation_study.py`.
4. **Statistical Validation:** Establish statistical significance via bootstrap confidence intervals and McNemar's paired test on identical test splits (`src/statistical_evaluation.py`).
5. **Hybrid Aspect-Based Sentiment Analysis (ABSA):** Evaluate a transparent hybrid ABSA pipeline (lexicon-based aspect detection + clause-level DistilBERT polarity) against a manually annotated 50-review benchmark (`src/absa_evaluation.py`).
6. **Production-Grade Deployment:** Expose real-time multi-model inference, probability distributions, agreement detection, and aspect breakdown through a FastAPI + React web application.
