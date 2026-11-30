# Project Presentation — Ecommerce Consumer Intelligence (15 Slides)

### Slide 1: Title
- **Title:** Ecommerce Consumer Intelligence: Multi-Model Sentiment, Cross-Domain Generalization & Hybrid ABSA
- **Presenter:** Dhanashri Shinde (Third-Year B.Tech Computer Engineering — Data Science)
- **Speaker Notes:** Introduce the project as an end-to-end NLP and consumer analytics platform built with Python, FastAPI, React, Streamlit, and DistilBERT.

### Slide 2: Introduction
- E-commerce reviews drive purchasing decisions and product quality feedback.
- Combining NLP sentiment mining with customer analytics turns raw text into business intelligence.
- **Speaker Notes:** Explain why unstructured text contains richer signals than 1–5 star ratings alone.

### Slide 3: Problem Statement
- Star ratings hide *why* customers are unhappy.
- Traditional Bag-of-Words models struggle with negation, contrast ("but"), and domain shift.
- **Speaker Notes:** Highlight the gap between coarse polarity and actionable aspect-level insights.

### Slide 4: Objectives
- Benchmark TF-IDF + LR/SVM vs. DistilBERT.
- Evaluate cross-domain generalization across 3 categories.
- Validate significance with Bootstrap CIs & McNemar's test.
- Deliver real-time ABSA and analytics via FastAPI + React + Streamlit.
- **Speaker Notes:** Emphasize both research rigor and full-stack engineering delivery.

### Slide 5: Existing System
- Single-model document polarity without aspect breakdown, cross-domain testing, or statistical validation.
- **Speaker Notes:** Contrast existing basic classifiers with our multi-model, statistically validated pipeline.

### Slide 6: Proposed System
- Multi-model inference (LR, Linear SVM, DistilBERT) + Clause-level ABSA + RFM/Churn/Forecasting analytics.
- **Speaker Notes:** Walk through how each component complements the others.

### Slide 7: System Architecture
- Show `research/figures/system_architecture.png` and `research/figures/data_flow_diagram.png`.
- **Speaker Notes:** Explain React (5173) -> FastAPI (8000) -> `SentimentPredictor` & `AspectSentimentAnalyzer`, plus Streamlit (`app/app.py`).

### Slide 8: Dataset
- 45,000 balanced Amazon reviews (15,000 each: Home & Kitchen, Appliances, Sports & Outdoors; 5,000 per class).
- Show `outputs/research_figures/05_sentiment_distribution.png`.
- **Speaker Notes:** Note strict overlap removal (`139–333` rows) for cross-domain testing.

### Slide 9: Methodology
- Stratified 80/20 splits (`seed=42`), train-only TF-IDF (`ngram_range=(1,2)`, 50k features), zero-leakage evaluation.
- **Speaker Notes:** Stress why fitting TF-IDF only on training data prevents data leakage.

### Slide 10: ML Models
- Logistic Regression (`calibrated_proba`), Linear SVM (`uncalibrated_decision_softmax`), DistilBERT (`distilbert-base-uncased`).
- **Speaker Notes:** Explain how each model makes predictions and how confidence scores differ.

### Slide 11: Hybrid Aspect-Based Sentiment Analysis (ABSA)
- Clause splitting on punctuation + contrasting conjunctions -> Regex aspect detection (6 aspects) -> DistilBERT clause polarity.
- Show `outputs/research_figures/04_aspect_f1_comparison.png`.
- **Speaker Notes:** Report 0.9167 micro-F1 detection and 0.9221 matched sentiment accuracy on 50 annotated reviews.

### Slide 12: Experimental Results
- Show `01_model_comparison.png`, `02_cross_domain_heatmap.png`, `06_bootstrap_confidence_intervals.png`.
- DistilBERT: `76.50%` vs LR `72.87%` ($p = 0.000010$, McNemar $\chi^2 = 19.6034$).
- **Speaker Notes:** Highlight both in-domain superiority and zero-shot cross-domain transfer (`70.93%` / `71.80%`).

### Slide 13: Live Application Demo / Screenshots
- Walk through Live Predictor (`http://localhost:5173/live-predict`): category selector, probability bars, phrase highlighting, 6-aspect cards, CSV export.
- **Speaker Notes:** Demonstrate a mixed-sentiment review live.

### Slide 14: Limitations & Future Scope
- Live weights are Home & Kitchen only; lexicon ABSA misses implicit Usability mentions (`0.6842` recall); SVM confidence is uncalibrated.
- Future: Domain-specific models, Platt/temperature scaling, learned span ABSA.
- **Speaker Notes:** Be transparent about limitations — examiners appreciate scientific honesty.

### Slide 15: Conclusion
- Statistically validated transformer superiority + interpretable ABSA + production-ready full-stack deployment.
- **Speaker Notes:** Thank the panel and invite questions.
