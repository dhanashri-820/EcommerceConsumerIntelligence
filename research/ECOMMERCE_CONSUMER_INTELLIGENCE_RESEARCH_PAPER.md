# Multi-Domain E-Commerce Sentiment Classification and Hybrid Aspect-Based Consumer Intelligence Using Fine-Tuned DistilBERT and Classical Linear Models

## 1. Abstract
Aggregate star ratings on e-commerce platforms conceal fine-grained product strengths, defect drivers, and domain-specific vocabulary shifts across categories. This work presents **Ecommerce Consumer Intelligence**, an end-to-end natural language processing (NLP) and analytics system evaluated on 45,000 balanced Amazon product reviews spanning three categories: *Home & Kitchen*, *Appliances*, and *Sports & Outdoors*. We benchmark TF-IDF + Logistic Regression, TF-IDF + Linear SVM, and fine-tuned DistilBERT on stratified 80/20 splits (`random_state=42`) and conduct strict overlap-free cross-domain generalization experiments across all six ordered category pairs. On the *Home & Kitchen* held-out test split ($N = 3,000$), DistilBERT achieves **76.50% accuracy** (95% bootstrap CI `[0.7503, 0.7783]`, Macro F1 `0.7660`), significantly outperforming Logistic Regression (**72.87%**, McNemar $\chi^2 = 19.6034$, $p = 0.000010$) and Linear SVM (**72.17%**). In zero-shot cross-domain transfer, DistilBERT retains **70.93%** accuracy on *Appliances* and **71.80%** on *Sports & Outdoors*, exceeding classical cross-domain baselines (`64.61%–70.41%`). Furthermore, we evaluate a hybrid clause-level Aspect-Based Sentiment Analysis (ABSA) pipeline across six aspects (*Quality, Price, Delivery, Durability, Design, Usability*) on 50 manually annotated reviews, obtaining **0.9167 micro-F1** for aspect detection and **0.9221 accuracy** (`0.6308` Macro F1) for matched-clause sentiment. The system is deployed via a FastAPI backend, React + TypeScript web interface, and Streamlit analytics dashboard.

## 2. Keywords
Sentiment Analysis, Aspect-Based Sentiment Analysis (ABSA), DistilBERT, Cross-Domain Generalization, TF-IDF, Statistical Significance, McNemar's Test, E-Commerce Analytics.

## 3. Introduction
Online marketplaces generate vast volumes of textual reviews containing actionable product feedback. Relying solely on document-level polarity or star ratings fails when a single review expresses contrasting opinions across product attributes (e.g., praising build quality while criticizing shipping delays). Simultaneously, deploying sentiment models across product verticals introduces lexical domain shift. Addressing both challenges requires combining contextual transformer representations with interpretable aspect segmentation and rigorous statistical validation.

## 4. Problem Statement
1. Classical Bag-of-Words classifiers degrade under domain shift and struggle with compositional negation and contrasting conjunctions.
2. Document-level sentiment obscures attribute-level failure drivers (*Quality, Price, Delivery, Durability, Design, Usability*).
3. Applied student and industry prototypes frequently lack paired statistical testing, leakage-free cross-domain splits, and honest reporting of confidence calibration.

## 5. Research Objectives
1. Benchmark TF-IDF linear baselines (Logistic Regression, Linear SVM) against fine-tuned DistilBERT.
2. Quantify in-domain vs. strict overlap-free cross-domain generalization across three e-commerce categories.
3. Validate performance differences using 1,000-iteration bootstrap confidence intervals and McNemar's paired test.
4. Evaluate a hybrid clause-level ABSA pipeline on an annotated multi-aspect benchmark.
5. Deploy a reproducible full-stack inference and analytics platform.

## 6. Literature Review
Linear classifiers over sparse TF-IDF n-grams have long served as strong text categorization baselines (Joachims, 1998; Pedregosa et al., 2011). Pre-trained bidirectional transformers such as BERT (Devlin et al., 2019) capture contextual dependencies via self-attention, while DistilBERT (Sanh et al., 2019) compresses BERT by 40% while retaining ~97% of its language understanding capability, enabling CPU-viable inference. Aspect-Based Sentiment Analysis was formalized in SemEval-2014 Task 4 (Pontiki et al., 2014) to decouple aspect identification from aspect polarity. For statistically valid classifier comparison on shared test sets, Efron (1979) introduced bootstrap resampling and McNemar (1947) / Dietterich (1998) established paired contingency testing.

## 7. Proposed System
The system integrates offline research evaluation (`src/cross_domain_evaluation.py`, `src/statistical_evaluation.py`, `src/absa_evaluation.py`) with two interactive frontends: a **FastAPI + React** web application for real-time multi-model prediction and ABSA, and a **Streamlit** dashboard (`app/app.py`) for RFM segmentation, churn prediction, cohort retention, and demand forecasting.

## 8. System Architecture
Illustrated in [`research/figures/system_architecture.png`](figures/system_architecture.png) and [`research/figures/data_flow_diagram.png`](figures/data_flow_diagram.png):
- **Presentation Layer:** React 18 + TypeScript + Vite (`frontend/`, port `5173`) and Streamlit (`app/app.py`).
- **API Layer:** FastAPI (`api.py`, port `8000`) with JWT HttpOnly cookie auth, `/api/predict/live`, and `/api/predict/enhanced`.
- **Inference Layer:** `SentimentPredictor` (`src/sentiment_predictor.py`) and `AspectSentimentAnalyzer` (`src/aspect_extraction.py`).
- **Storage Layer:** `data/processed/*.csv` and `models/` (`sentiment_model/`, `*_home.joblib`).

## 9. Dataset Description
Three balanced Amazon review datasets (`15,000` rows each; `5,000` Negative / `5,000` Neutral / `5,000` Positive; `45,000` total):
- `data/processed/home_kitchen_balanced.csv` (0 null texts, 147 duplicate texts)
- `data/processed/appliances_balanced.csv` (4 null texts, 390 duplicate texts)
- `data/processed/sports_outdoors_balanced.csv` (0 null texts, 315 duplicate texts)

## 10. Data Preprocessing
Missing texts are replaced with empty strings; sentiment labels are lowercased and stripped. Within-domain evaluation applies stratified 80/20 splits (`random_state=42`). `TfidfVectorizer` (`ngram_range=(1,2)`, `max_features=50000`, `sublinear_tf=True`, `strip_accents="unicode"`) is fitted strictly on training folds. Cross-domain evaluation removes exact text overlaps (`139–333` rows per pair) prior to scoring.

## 11. Methodology
We execute: (1) Within-domain 80/20 evaluation across all 3 domains; (2) 6-pair overlap-free cross-domain transfer for LR and SVM, plus zero-shot DistilBERT on unseen target 20% test splits; (3) 1,000-iteration bootstrap CIs and Edwards-corrected McNemar's test on *Home & Kitchen* ($N=3,000$); and (4) 50-review ABSA evaluation.

## 12. Machine Learning Models
- **Logistic Regression:** Multinomial `lbfgs` (`C=1.0`, `max_iter=1000`), outputs calibrated `predict_proba()`.
- **Linear SVM (`LinearSVC`):** `C=1.0`, `max_iter=2000`; live serving applies softmax to raw `decision_function()` margins (`uncalibrated_decision_softmax`).
- **DistilBERT:** Fine-tuned `distilbert-base-uncased` (`max_length=128`, 3 epochs, `lr=2e-5`).

## 13. Aspect-Based Sentiment Analysis
`AspectSentimentAnalyzer` splits reviews on punctuation and contrasting conjunctions (`but`, `however`, `although`, `though`, `yet`, `while`, `whereas`), detects aspects via word-boundary regex over 6 curated lexicons, and classifies each clause using DistilBERT.

## 14. Experimental Setup
Executed on Windows using Python `3.14.7`, PyTorch `2.13.0+cpu`, Transformers `5.16.1`, and scikit-learn `1.9.0` with `random_seed=42` ([`experiment_config.json`](../experiment_config.json)).

## 15. Results and Discussion
- **Within-Domain (Home & Kitchen, $N=3,000$):** DistilBERT achieved **76.50%** accuracy (`0.7660` Macro F1), outperforming Logistic Regression (**72.87%**, `0.7307` Macro F1) and Linear SVM (**72.17%**, `0.7224` Macro F1). On *Appliances* and *Sports & Outdoors* 20% splits, LR achieved **71.17%** and **72.03%** vs. SVM's **69.50%** and **71.30%**.
- **Cross-Domain Generalization:** Classical models dropped ~2–6 percentage points when transferred across domains (`64.61%–70.41%`). Zero-shot DistilBERT achieved **70.93%** on *Appliances* and **71.80%** on *Sports & Outdoors*.
- **ABSA Benchmark (50 reviews, 77 matched pairs):** Aspect detection achieved **0.9167 micro-F1** (`0.9198` macro-F1), with `Usability` showing the lowest recall (`0.6842`). Matched clause sentiment achieved **0.9221 accuracy** and **0.6308 Macro F1**.

## 16. Statistical Analysis
Bootstrap 95% CIs (`n=1,000`) confirm non-overlapping accuracy intervals between DistilBERT (`[0.7503, 0.7783]`) and both linear models (`[0.7130, 0.7433]` LR; `[0.7053, 0.7370]` SVM). McNemar's test confirms DistilBERT's gain over Logistic Regression is statistically significant ($\chi^2 = 19.6034$, $p = 0.000010$), whereas the difference between Logistic Regression and Linear SVM is not ($\chi^2 = 1.6598$, $p = 0.197637$).

## 17. Limitations
1. Live serving weights in `models/` are trained only on *Home & Kitchen*.
2. Keyword-based ABSA misses implicit aspect expressions (e.g., `Usability` recall `0.6842`).
3. ABSA benchmark size is 50 reviews.
4. `LinearSVC` and DistilBERT confidence scores are uncalibrated.
5. `src/ablation_study.py` and `src/error_analysis.py` are implemented but pending full execution.

## 18. Future Scope
Train domain-specific *Appliances* and *Sports & Outdoors* models, apply Platt/temperature scaling for probability calibration, adopt learned span-based neural ABSA, and expand the annotated ABSA benchmark to 500+ reviews.

## 19. Conclusion
Fine-tuned DistilBERT delivers a statistically significant improvement over TF-IDF linear baselines both in-domain (`+3.63%` over LR) and in zero-shot cross-domain transfer, while clause-level hybrid ABSA provides interpretable multi-aspect diagnostics in a reproducible full-stack platform.

## 20. References
1. Devlin, J., et al. (2019). *BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding.* NAACL-HLT.
2. Sanh, V., et al. (2019). *DistilBERT, a distilled version of BERT.* NeurIPS EMC² Workshop.
3. Joachims, T. (1998). *Text Categorization with Support Vector Machines.* ECML.
4. Pontiki, M., et al. (2014). *SemEval-2014 Task 4: Aspect Based Sentiment Analysis.* SemEval.
5. McNemar, Q. (1947). *Note on the sampling error of the difference between correlated proportions.* Psychometrika, 12(2), 153–157.
6. Dietterich, T. G. (1998). *Approximate Statistical Tests for Comparing Supervised Classification Learning Algorithms.* Neural Computation, 10(7).
7. Efron, B. (1979). *Bootstrap Methods: Another Look at the Jackknife.* Annals of Statistics, 7(1), 1–26.
8. Pedregosa, F., et al. (2011). *Scikit-learn: Machine Learning in Python.* JMLR, 12, 2825–2830.
9. Wolf, T., et al. (2020). *Transformers: State-of-the-Art Natural Language Processing.* EMNLP System Demonstrations.
