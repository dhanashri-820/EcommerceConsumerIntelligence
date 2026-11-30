# 01 — Problem Statement

## Background
E-commerce platforms generate millions of unstructured customer reviews across diverse product categories such as Home & Kitchen, Appliances, and Sports & Outdoors. While aggregate star ratings provide a coarse satisfaction signal, they obscure fine-grained product strengths, recurring failure modes, and category-specific customer expectations.

## Problem Definition
Existing consumer feedback pipelines in small-to-medium e-commerce analytics systems suffer from four key limitations:
1. **Model-to-Domain Shift:** Traditional Bag-of-Words / TF-IDF linear classifiers trained on one product category often degrade when applied to another category with different vocabulary and sentiment expressions.
2. **Coarse Document-Level Sentiment:** Document-level polarity (Positive / Neutral / Negative) fails to capture mixed-sentiment reviews (e.g., praising build quality while criticizing shipping delays).
3. **Lack of Statistical Rigor:** Many applied NLP dashboards report single-split point estimates without confidence intervals, paired significance tests, or structured error analysis.
4. **Disconnected Analytics:** Sentiment models are rarely integrated with downstream consumer intelligence (churn risk, complaint topic breakdown, and real-time inference APIs).

## Core Research Question
How can a unified, reproducible NLP and consumer intelligence platform combine classical linear models (TF-IDF + Logistic Regression / Linear SVM) with fine-tuned transformer models (DistilBERT) and clause-level Aspect-Based Sentiment Analysis (ABSA) to deliver reliable, interpretable, and cross-domain e-commerce insights?
