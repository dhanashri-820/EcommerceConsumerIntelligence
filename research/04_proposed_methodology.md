# 04 — Proposed Methodology

## System Architecture
The platform follows a modular pipeline separating offline ML/NLP research from real-time serving:

1. **Data Processing (`src/data_processing.py`):**
   - Loads balanced Amazon product review datasets across 3 domains (`Home & Kitchen`, `Appliances`, `Sports & Outdoors`).
   - Maps star ratings to 3-class sentiment labels (`negative`, `neutral`, `positive`) and applies stratified train/test splitting (`random_seed = 42`, `test_size = 0.2`).

2. **Sentiment Classification (`src/sentiment_predictor.py`, `src/model_comparison.py`):**
   - **TF-IDF + Logistic Regression / Linear SVM:** Sparse `TfidfVectorizer` (unigrams + bigrams, `max_features=50000`, `sublinear_tf=True`).
   - **DistilBERT:** Fine-tuned `distilbert-base-uncased` (`max_length=128`, 3 epochs, `lr=2e-5`) outputting softmax probabilities over `{negative, neutral, positive}`.

3. **Hybrid Aspect-Based Sentiment Analysis (`src/aspect_extraction.py`):**
   - **Clause Segmentation:** Splits reviews on sentence punctuation and contrasting conjunctions (`but`, `however`, `although`, `though`, `yet`, `while`, `whereas`).
   - **Aspect Detection:** Matches 6 predefined e-commerce aspect lexicons (`Quality`, `Price`, `Delivery`, `Durability`, `Design`, `Usability`) via word-boundary regex.
   - **Clause Sentiment:** Runs DistilBERT inference independently on each matched clause.

4. **Research Evaluation Suite:**
   - Cross-domain transfer matrix (`src/cross_domain_evaluation.py`)
   - Feature/model ablation (`src/ablation_study.py`)
   - Bootstrap CI & McNemar's test (`src/statistical_evaluation.py`)
   - Linguistic error taxonomy (`src/error_analysis.py`)
   - Annotated ABSA benchmark (`src/absa_evaluation.py`)
