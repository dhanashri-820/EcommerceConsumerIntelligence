# 03 — Literature Review Outline

## 1. Classical Text Classification for Sentiment Analysis
- **Bag-of-Words & TF-IDF with Linear Models:** Linear Support Vector Machines (Joachims, 1998) and Logistic Regression over sparse TF-IDF n-grams remain strong, computationally efficient baselines for high-dimensional text classification.
- **Limitations:** Struggle with compositional negation ("not as bad as expected"), long-range contrast ("but", "however"), and out-of-vocabulary domain terms.

## 2. Pre-trained Transformer Architectures
- **BERT & DistilBERT:** Bidirectional Encoder Representations from Transformers (Devlin et al., 2019) capture contextual semantics via self-attention. DistilBERT (Sanh et al., 2019) retains ~97% of BERT's language understanding capacity with 40% fewer parameters and 60% faster inference, making it suitable for CPU-bound production APIs.

## 3. Aspect-Based Sentiment Analysis (ABSA)
- **Task Formulation:** SemEval ABSA tasks (Pontiki et al., 2014) formalize aspect term/category extraction and aspect polarity classification.
- **Hybrid vs. End-to-End Approaches:** Lexicon/rule-based aspect detection paired with neural clause-level classifiers offers high interpretability and zero-shot domain control, whereas end-to-end sequence-labeling/generative ABSA requires large aspect-annotated corpora.

## 4. Statistical Rigor in NLP Evaluation
- **Resampling & Paired Tests:** Non-parametric bootstrap confidence intervals (Efron, 1979) and McNemar's test (McNemar, 1947; Dietterich, 1998) are recommended over single-run accuracy comparisons when evaluating classifiers on shared test sets.
