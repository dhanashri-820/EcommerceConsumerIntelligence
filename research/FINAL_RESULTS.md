# Final Experimental Results — Ecommerce Consumer Intelligence

All metrics below are directly observed from executed scripts and saved outputs in `outputs/`.

---

## 1. Within-Domain Sentiment Classification (80/20 Stratified Split, `N = 3,000` per domain, `seed = 42`)
Source: [`outputs/cross_domain/cross_domain_metrics.csv`](../outputs/cross_domain/cross_domain_metrics.csv)

| Domain | Model | Accuracy | Macro Precision | Macro Recall | Macro F1 | Weighted F1 |
|---|---|---:|---:|---:|---:|---:|
| Home & Kitchen | Logistic Regression | 0.7287 | 0.7341 | 0.7287 | 0.7307 | 0.7307 |
| Home & Kitchen | Linear SVM | 0.7217 | 0.7233 | 0.7217 | 0.7224 | 0.7224 |
| Home & Kitchen | **DistilBERT** | **0.7650** | **0.7684** | **0.7650** | **0.7660** | **0.7660** |
| Appliances | Logistic Regression | 0.7117 | 0.7142 | 0.7117 | 0.7127 | 0.7127 |
| Appliances | Linear SVM | 0.6950 | 0.6966 | 0.6950 | 0.6957 | 0.6957 |
| Sports & Outdoors | Logistic Regression | 0.7203 | 0.7199 | 0.7203 | 0.7201 | 0.7201 |
| Sports & Outdoors | Linear SVM | 0.7130 | 0.7092 | 0.7130 | 0.7105 | 0.7105 |

---

## 2. Cross-Domain Generalization (Strict Overlap-Free Evaluation)
Source: [`outputs/cross_domain/cross_domain_metrics.csv`](../outputs/cross_domain/cross_domain_metrics.csv)

### A. Classical Models (Full Target Domain minus Exact Source Overlaps)
| Source → Target | Excluded Overlaps | Test N | Model | Accuracy | Macro F1 |
|---|---:|---:|---|---:|---:|
| Home & Kitchen → Appliances | 276 | 14,724 | LR | 0.6613 | 0.6595 |
| Home & Kitchen → Appliances | 276 | 14,724 | SVM | 0.6502 | 0.6480 |
| Home & Kitchen → Sports & Outdoors | 190 | 14,810 | LR | 0.6788 | 0.6832 |
| Home & Kitchen → Sports & Outdoors | 190 | 14,810 | SVM | 0.6639 | 0.6680 |
| Appliances → Home & Kitchen | 147 | 14,853 | LR | 0.6636 | 0.6697 |
| Appliances → Home & Kitchen | 147 | 14,853 | SVM | 0.6533 | 0.6593 |
| Appliances → Sports & Outdoors | 255 | 14,745 | LR | 0.6633 | 0.6697 |
| Appliances → Sports & Outdoors | 255 | 14,745 | SVM | 0.6487 | 0.6543 |
| Sports & Outdoors → Home & Kitchen | 139 | 14,861 | LR | **0.7041** | **0.7060** |
| Sports & Outdoors → Home & Kitchen | 139 | 14,861 | SVM | 0.6878 | 0.6880 |
| Sports & Outdoors → Appliances | 333 | 14,667 | LR | 0.6626 | 0.6628 |
| Sports & Outdoors → Appliances | 333 | 14,667 | SVM | 0.6461 | 0.6471 |

### B. Zero-Shot Cross-Domain DistilBERT (Trained on Home & Kitchen, Evaluated on 20% Test Splits, `N = 3,000`)
| Source → Target | Accuracy | Macro Precision | Macro Recall | Macro F1 |
|---|---:|---:|---:|---:|
| Home & Kitchen → Appliances | **0.7093** | 0.7193 | 0.7093 | **0.7103** |
| Home & Kitchen → Sports & Outdoors | **0.7180** | 0.7263 | 0.7180 | **0.7210** |

**Key Finding:** Fine-tuned DistilBERT retains strong zero-shot cross-domain transfer (`70.93%` on Appliances, `71.80%` on Sports & Outdoors), outperforming cross-domain TF-IDF + LR (`66.13%` and `67.88%`) and Linear SVM (`65.02%` and `66.39%`).

---

## 3. Statistical Validation (Home & Kitchen Test Split, `N = 3,000`)
Sources: [`outputs/statistical/bootstrap_confidence_intervals.csv`](../outputs/statistical/bootstrap_confidence_intervals.csv), [`outputs/statistical/mcnemar_test_results.csv`](../outputs/statistical/mcnemar_test_results.csv)

### A. 95% Bootstrap Confidence Intervals (`n = 1,000`)
| Model | Accuracy | Acc 95% CI | Macro F1 | Macro F1 95% CI |
|---|---:|---|---:|---|
| Logistic Regression | 0.7287 | [0.7130, 0.7433] | 0.7307 | [0.7153, 0.7448] |
| Linear SVM | 0.7217 | [0.7053, 0.7370] | 0.7224 | [0.7060, 0.7371] |
| **DistilBERT** | **0.7650** | **[0.7503, 0.7783]** | **0.7660** | **[0.7512, 0.7790]** |

### B. McNemar's Paired Significance Test (Edwards Continuity Correction)
- **Logistic Regression vs. Linear SVM:** `b = 131`, `c = 110`, $\chi^2 = 1.6598$, $p = 0.197637$ (**Not statistically significant** at $\alpha = 0.05$).
- **Logistic Regression vs. DistilBERT:** `b = 243`, `c = 352`, $\chi^2 = 19.6034$, $p = 0.000010$ (**Statistically significant**, $p < 0.001$).

---

## 4. ABSA 50-Review Benchmark (`src/absa_evaluation.py`)
Sources: [`outputs/absa_evaluation/absa_eval_metrics.json`](../outputs/absa_evaluation/absa_eval_metrics.json), [`outputs/absa_evaluation/absa_per_aspect_report.csv`](../outputs/absa_evaluation/absa_per_aspect_report.csv)

- **Aspect Detection (Micro):** Precision `0.9277`, Recall `0.9059`, F1 `0.9167` (**Macro F1:** `0.9198`)
- **Aspect Sentiment on Matched Clauses (`n = 77`):** Accuracy `0.9221`, Macro F1 `0.6308`

| Aspect | TP | FP | FN | Precision | Recall | F1 | Matched Sent. Acc | Support |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Quality | 17 | 2 | 0 | 0.8947 | 1.0000 | 0.9444 | 1.0000 | 17 |
| Price | 12 | 2 | 1 | 0.8571 | 0.9231 | 0.8889 | 0.8333 | 12 |
| Delivery | 11 | 2 | 0 | 0.8462 | 1.0000 | 0.9167 | 0.9091 | 11 |
| Durability | 13 | 0 | 0 | 1.0000 | 1.0000 | 1.0000 | 1.0000 | 13 |
| Design | 11 | 0 | 1 | 1.0000 | 0.9167 | 0.9565 | 1.0000 | 11 |
| Usability | 13 | 0 | 6 | 1.0000 | 0.6842 | 0.8125 | 0.7692 | 13 |

---

## 5. Pending Experiments
- `src/ablation_study.py` (`outputs/ablation/`) — Implemented & syntax-verified; full sweep pending execution.
- `src/error_analysis.py` (`outputs/error_analysis/`) — Implemented & syntax-verified; full run pending execution.
