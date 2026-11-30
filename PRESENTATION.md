# Presentation Outline — Ecommerce Consumer Intelligence (15 Slides)

1. **Title:** Ecommerce Consumer Intelligence — Multi-Model Sentiment, Cross-Domain Generalization & Hybrid ABSA (Dhanashri Shinde, Third-Year B.Tech Computer Engineering — Data Science).
2. **Introduction:** Transforming unstructured e-commerce product reviews into fine-grained sentiment and customer analytics.
3. **Problem Statement:** Star ratings obscure attribute-level feedback; Bag-of-Words models degrade across product categories and miss contrasting clauses.
4. **Objectives:** Benchmark LR, SVM, and DistilBERT; evaluate 6-pair cross-domain transfer; validate via Bootstrap CIs & McNemar's test; deploy via FastAPI + React + Streamlit.
5. **Existing System:** Single-model document-level polarity without aspect attribution, overlap-free cross-domain testing, or paired significance validation.
6. **Proposed System:** Multi-model inference + clause-level ABSA + RFM/churn/forecasting analytics served through a SaaS React UI and Streamlit dashboard.
7. **Architecture:** React + TypeScript (Vite, port 5173) → FastAPI (`api.py`, port 8000, JWT auth) → `SentimentPredictor` & `AspectSentimentAnalyzer` (`research/figures/system_architecture.png`).
8. **Dataset:** 45,000 balanced Amazon reviews across Home & Kitchen, Appliances, and Sports & Outdoors (15,000 each; 5,000 Neg / 5,000 Neu / 5,000 Pos).
9. **Methodology:** Stratified 80/20 splits (`random_state=42`), train-only TF-IDF (`ngram_range=(1,2)`, 50k features), strict cross-domain overlap removal (`139–333` rows excluded).
10. **Models:** Multinomial Logistic Regression (`calibrated_proba`), Linear SVM (`uncalibrated_decision_softmax`), Fine-Tuned DistilBERT (`distilbert-base-uncased`).
11. **ABSA:** Contrasting-conjunction clause splitting + 6-aspect regex detection + DistilBERT clause scoring (`0.9167` micro-F1 detection, `0.9221` matched sentiment accuracy on 50 reviews).
12. **Experimental Results:** Home & Kitchen ($N=3,000$): DistilBERT `76.50%` > LR `72.87%` > SVM `72.17%`; Zero-shot DistilBERT cross-domain: `70.93%` (Appliances), `71.80%` (Sports & Outdoors).
13. **Dashboard Demonstration:** Live Prediction (probability bars, phrase highlighting, 6 aspects, CSV export), Overview KPIs & trends, Review Explorer, Research & Evaluation, Reports.
14. **Conclusion:** DistilBERT delivers statistically significant accuracy gains in-domain and cross-domain, paired with interpretable ABSA in a tested full-stack platform.
15. **Future Scope:** Domain-specific Appliances/Sports weights, Platt/temperature probability calibration, learned span-based ABSA, and executing `ablation_study.py` + `error_analysis.py`.
