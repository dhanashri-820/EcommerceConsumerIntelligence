# Viva Questions & Answers — Ecommerce Consumer Intelligence (50 Q&As)

### Project Overview & Problem Statement
1. **What is Ecommerce Consumer Intelligence?**
   An end-to-end NLP and analytics platform analyzing 45,000 Amazon reviews across 3 categories using Logistic Regression, Linear SVM, DistilBERT, hybrid ABSA, RFM/churn modeling, FastAPI, React, and Streamlit.
2. **What problem does your project solve?**
   Aggregate star ratings hide *why* customers are unhappy. Our system extracts aspect-level sentiment (Quality, Price, Delivery, Durability, Design, Usability) and compares classical ML vs. transformers across domains.
3. **Why did you choose a 3-class sentiment setup (Negative, Neutral, Positive)?**
   3-class classification captures neutral/mixed reviews instead of forcing every review into binary positive or negative.
4. **What are the three product categories in your dataset?**
   Home & Kitchen, Appliances, and Sports & Outdoors (15,000 balanced reviews each).
5. **What are the six ABSA aspects?**
   Quality, Price, Delivery, Durability, Design, and Usability.

### Dataset & Data Preprocessing
6. **How is your dataset balanced?**
   Each domain CSV has 15,000 rows with exactly 5,000 negative, 5,000 neutral, and 5,000 positive reviews.
7. **How do you handle missing values in review text?**
   Null texts (e.g., 4 rows in Appliances) are filled with empty strings (`fillna("")`) and cast to `str`, while sentiment labels are lowercased and stripped.
8. **How do you split the data for training and testing?**
   Using an 80/20 stratified split (`train_test_split(..., test_size=0.2, random_state=42, stratify=sentiment)`), producing 12,000 train and 3,000 test reviews per domain.
9. **What is stratified splitting and why use it?**
   It preserves the exact 1:1:1 class ratio in both training and test sets so evaluation metrics are unbiased.
10. **What is data leakage and how did you prevent it?**
    Data leakage occurs when test information influences training (e.g., fitting TF-IDF on the full dataset). We fit `TfidfVectorizer` strictly on `X_train` and remove exact source-target text overlaps (`139–333` rows) in cross-domain tests.

### TF-IDF & Classical ML Models
11. **What is TF-IDF?**
    Term Frequency–Inverse Document Frequency weights words higher when they appear frequently in a review but rarely across the corpus.
12. **Why did you use `ngram_range=(1, 2)` and `sublinear_tf=True`?**
    Bigrams capture short phrases like `"not good"` or `"fast shipping"`, and `sublinear_tf` applies `1 + log(tf)` dampening to repeated words.
13. **How does Logistic Regression work for 3-class sentiment?**
    It fits a linear model with multinomial cross-entropy loss (`lbfgs` solver) and outputs calibrated class probabilities via softmax (`predict_proba`).
14. **How does Linear SVM (`LinearSVC`) work?**
    It finds the maximum-margin hyperplanes separating classes in the 50,000-dimensional TF-IDF space.
15. **Why are SVM confidence scores labeled `uncalibrated_decision_softmax`?**
    `LinearSVC` outputs raw signed distances (`decision_function`), not probabilities. Applying softmax turns them into pseudo-probabilities, which are uncalibrated compared to Logistic Regression's `predict_proba()`.

### DistilBERT & Transformers
16. **What is DistilBERT?**
    A distilled version of BERT (Sanh et al., 2019) with 6 transformer layers instead of 12, retaining ~97% of BERT's performance with 40% fewer parameters and faster CPU inference.
17. **How does self-attention help in sentiment analysis?**
    Self-attention lets every token attend to every other token in the review, resolving long-range negation and contrasting clauses like *"looks great, but broke in a week"*.
18. **What hyperparameters were used for DistilBERT?**
    `max_length=128`, `epochs=3`, `batch_size=16`, `learning_rate=2e-5`, `warmup_steps=500`.
19. **Why did DistilBERT outperform LR and SVM?**
    On Home & Kitchen ($N=3,000$), DistilBERT achieved `76.50%` accuracy vs. LR (`72.87%`) and SVM (`72.17%`) because contextual embeddings handle negation, sarcasm, and unseen phrasing better than bag-of-ngrams.
20. **How is DistilBERT served efficiently in FastAPI?**
    It is loaded once as a lazy singleton (`get_predictor()`), set to `.eval()` mode, and run inside `torch.no_grad()`, giving ~60–97 ms warm inference.

### Aspect-Based Sentiment Analysis (ABSA)
21. **How does your ABSA pipeline work?**
    It splits a review into clauses on punctuation and contrasting conjunctions (`but`, `however`, `although`, `yet`), matches aspect keywords via word-boundary regex, and runs DistilBERT on each matched clause.
22. **Why split on contrasting conjunctions before scoring?**
    In *"Great quality, but delivery was terrible"*, scoring the whole review blurs both sentiments. Clause splitting lets DistilBERT score *"Great quality"* as Positive and *"delivery was terrible"* as Negative.
23. **How did you evaluate ABSA?**
    Against a manually annotated 50-review benchmark (`77` aspect-sentiment pairs) in `src/absa_evaluation.py`.
24. **What were your ABSA evaluation results?**
    Aspect detection achieved `0.9277` micro precision, `0.9059` recall, and `0.9167` micro F1 (`0.9198` macro F1). Matched clause sentiment achieved `0.9221` accuracy and `0.6308` macro F1.
25. **Why is Usability recall lower (`0.6842`) than Durability (`1.0000`)?**
    Customers often describe usability implicitly (e.g., *"took 2 minutes to set up"*) without using explicit keywords like `"easy to use"` or `"usability"`.

### Cross-Domain Evaluation & Metrics
26. **What is cross-domain evaluation?**
    Training a model on one product category (e.g., Home & Kitchen) and testing it on unseen categories (Appliances or Sports & Outdoors) to measure generalization.
27. **Why do classical models drop in cross-domain accuracy?**
    Because TF-IDF relies on domain-specific vocabulary (e.g., *"blender"* vs. *"dumbbell"*), dropping from `~71–73%` in-domain to `64.61%–70.41%` cross-domain.
28. **How did DistilBERT perform in cross-domain transfer?**
    Zero-shot DistilBERT (trained only on Home & Kitchen) achieved `70.93%` on Appliances and `71.80%` on Sports & Outdoors, outperforming cross-domain LR (`66.13%`, `67.88%`) and SVM (`65.02%`, `66.39%`).
29. **Define Precision, Recall, and F1-Score.**
    Precision = $TP/(TP+FP)$, Recall = $TP/(TP+FN)$, and F1 = $2 \cdot P \cdot R / (P + R)$ (harmonic mean).
30. **What is the difference between Macro F1 and Micro/Weighted F1?**
    Macro F1 averages F1 equally across all classes regardless of support; Micro F1 aggregates global TP/FP/FN; Weighted F1 weights by class support.
31. **What is a Confusion Matrix?**
    An $N \times N$ table where rows are true labels and columns are predicted labels, revealing which classes (such as Neutral vs. Positive/Negative) get confused most often.

### Statistical Validation
32. **What is a Bootstrap Confidence Interval?**
    Resampling the 3,000-row test predictions with replacement $n=1,000$ times to compute the empirical 2.5th and 97.5th percentiles (95% CI).
33. **What were your 95% Bootstrap CIs for Accuracy?**
    DistilBERT: `[0.7503, 0.7783]`; Logistic Regression: `[0.7130, 0.7433]`; Linear SVM: `[0.7053, 0.7370]`.
34. **What is McNemar's test and why use it?**
    A paired non-parametric test comparing two classifiers on the exact same test examples using discordant pairs ($b$: A right & B wrong; $c$: A wrong & B right).
35. **What did McNemar's test show in your project?**
    DistilBERT vs. LR was highly significant ($\chi^2 = 19.6034$, $p = 0.000010$), while LR vs. SVM was not significant ($\chi^2 = 1.6598$, $p = 0.197637$).

### Backend, Frontend & Architecture
36. **Why did you choose FastAPI for the backend?**
    FastAPI provides automatic Pydantic request/response validation, OpenAPI/Swagger docs (`/docs`), and fast JSON serialization.
37. **What is the difference between `/api/predict/live` and `/api/predict/enhanced`?**
    `/api/predict/live` returns compact model labels, confidence, and aspects; `/api/predict/enhanced` adds full 3-class probabilities, `confidence_type`, matched ABSA keywords/clauses, warnings, and UTC timestamp.
38. **How does the React frontend communicate with FastAPI?**
    Via Axios (`apiClient` in `frontend/src/lib/api.ts`) using Vite's `/api` proxy in `vite.config.ts` to `http://127.0.0.1:8000`.
39. **How is authentication implemented?**
    SQLite user persistence (`src/auth.py`) with JWT tokens stored in HttpOnly cookies.
40. **Why did `--reload` cause issues on Windows with Uvicorn?**
    Uvicorn's Windows reloader spawns a subprocess that can stall or fail when importing PyTorch/Transformers, so running without `--reload` ensures reliable startup.
41. **What happens if a user selects `Appliances` in Live Predictor?**
    Because only Home & Kitchen weights are stored in `models/`, `/api/predict/enhanced` runs the Home & Kitchen models and appends an explicit warning so there is no silent misrepresentation.
42. **What features does the Live Predictor UI provide?**
    Category selector, manual Predict button, auto-predict toggle, 3-class probability bars, inline keyword highlighting, 6-aspect cards, warnings, and `localStorage` history with CSV export.
43. **What does the Streamlit dashboard (`app/app.py`) provide?**
    RFM customer segmentation, churn prediction (LR vs. Random Forest), quarterly cohort retention heatmaps, and 90-day demand forecasting.
44. **How do you ensure reproducibility across experiments?**
    Fixed `random_seed = 42` in `experiment_config.json`, stratified splits, train-only TF-IDF fitting, and saved CSV/JSON metrics.
45. **How did you test your application?**
    Automated `unittest` suite (`tests/`) covering API endpoints, model loading, probability sums, ABSA detection, and data processing, plus `tsc --noEmit` and `vite build`.

### Limitations & Future Work
46. **Why is `SentimentPredictor` fallback important?**
    If any model file fails to load (e.g., restricted Windows Application Control policies), `predict_all()` gracefully skips the missing model instead of crashing the API.
47. **What are the main limitations of your ABSA module?**
    It relies on fixed keyword lexicons (missing implicit mentions) and was benchmarked on 50 reviews.
48. **Why is Neutral the hardest class in sentiment analysis?**
    Neutral reviews often mix mild praise and mild criticism, sitting on the boundary between Positive and Negative.
49. **How would you calibrate Linear SVM probabilities in the future?**
    By wrapping `LinearSVC` with scikit-learn's `CalibratedClassifierCV` (Platt scaling / isotonic regression) on a validation fold.
50. **What is your recommended next research milestone?**
    Execute the remaining `ablation_study.py` and `error_analysis.py` scripts, train domain-specific Appliances and Sports & Outdoors weights, and expand the ABSA benchmark to 500+ annotated reviews.
