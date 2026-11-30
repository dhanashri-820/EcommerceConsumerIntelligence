# Project Summary — Ecommerce Consumer Intelligence

**Author:** Dhanashri Shinde (Third-Year B.Tech Computer Engineering — Data Science)

## Overview
**Ecommerce Consumer Intelligence** is an end-to-end NLP and consumer analytics platform that transforms 45,000 multi-domain Amazon customer reviews (`Home & Kitchen`, `Appliances`, `Sports & Outdoors`) into actionable sentiment, aspect-level diagnostics, and customer retention intelligence.

## Core Capabilities
1. **Multi-Model Sentiment Classification:** Compares TF-IDF + Logistic Regression (`72.87%` Acc), TF-IDF + Linear SVM (`72.17%` Acc), and fine-tuned DistilBERT (`76.50%` Acc, statistically significant $p = 0.000010$ via McNemar's test) on Home & Kitchen's 3,000-review held-out test set.
2. **Cross-Domain Generalization:** Evaluates all 6 ordered cross-domain transfer pairs under strict overlap-free filtering (`outputs/cross_domain/cross_domain_metrics.csv`). Zero-shot DistilBERT achieves `70.93%` on Appliances and `71.80%` on Sports & Outdoors.
3. **Hybrid Aspect-Based Sentiment Analysis (ABSA):** Splits reviews on contrasting conjunctions, detects 6 e-commerce aspects (`Quality`, `Price`, `Delivery`, `Durability`, `Design`, `Usability`) via curated regex lexicons, and scores each clause with DistilBERT (`0.9167` micro F1 aspect detection, `0.9221` matched sentiment accuracy on 50 annotated reviews).
4. **Full-Stack Web Platform:**
   - **FastAPI Backend (`api.py`):** JWT + HttpOnly cookie auth, analytics endpoints, and real-time `/api/predict/live` + `/api/predict/enhanced` inference.
   - **React 18 + TypeScript + Vite Frontend (`frontend/`):** Interactive analytics views plus an upgraded Live Predictor with category selector, probability bars, phrase highlighting, 6-aspect cards, and CSV history export.
   - **Streamlit Dashboard (`app/app.py`):** RFM segmentation, churn modeling, cohort retention, and 90-day forecasting.
