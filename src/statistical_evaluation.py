"""
Statistical Evaluation of Sentiment Classifiers.

Produces:
  1. Bootstrap confidence intervals (n=1 000) for accuracy and macro-F1.
  2. McNemar's test comparing LR vs SVM, and best traditional vs DistilBERT.

Results are saved to outputs/statistical/ as two CSV files.
"""

import json
import os
import sys
import warnings
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import numpy as np
import pandas as pd
from scipy.stats import chi2 as chi2_dist
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, f1_score
from sklearn.model_selection import train_test_split
from sklearn.svm import LinearSVC

warnings.filterwarnings("ignore")

# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------
PROJECT_ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = PROJECT_ROOT / "data" / "processed"
MODELS_DIR = PROJECT_ROOT / "models"
OUTPUT_DIR = PROJECT_ROOT / "outputs" / "statistical"

RANDOM_STATE = 42
N_BOOTSTRAP = 1_000
LABEL_ORDER = ["negative", "neutral", "positive"]


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def load_home_kitchen() -> pd.DataFrame:
    """Load the Home & Kitchen balanced dataset."""
    path = DATA_DIR / "home_kitchen_balanced.csv"
    if not path.exists():
        raise FileNotFoundError(f"Dataset not found: {path}")
    df = pd.read_csv(path)
    df["text"] = df["text"].fillna("").astype(str)
    df["sentiment"] = df["sentiment"].astype(str).str.lower().str.strip()
    print(f"Loaded Home & Kitchen: {len(df):,} rows")
    return df


def try_load_distilbert() -> Optional[Any]:
    """Attempt to load the DistilBERT model; return a batch predict callable or None."""
    try:
        import torch
        from transformers import AutoModelForSequenceClassification, AutoTokenizer

        model_path = MODELS_DIR / "sentiment_model"
        if not model_path.exists():
            print("  DistilBERT checkpoint not found – skipping.")
            return None
        tokenizer = AutoTokenizer.from_pretrained(str(model_path))
        model = AutoModelForSequenceClassification.from_pretrained(str(model_path))
        device = torch.device("cpu")
        model.to(device).eval()
        id_to_label = {0: "negative", 1: "neutral", 2: "positive"}

        def _predict_batch(texts: List[str], batch_size: int = 64) -> np.ndarray:
            all_preds: List[str] = []
            for start in range(0, len(texts), batch_size):
                batch = texts[start : start + batch_size]
                inputs = tokenizer(
                    batch, return_tensors="pt", truncation=True,
                    padding=True, max_length=128,
                ).to(device)
                with torch.no_grad():
                    logits = model(**inputs).logits
                pred_ids = torch.argmax(logits, dim=1).cpu().numpy()
                all_preds.extend([id_to_label[int(i)] for i in pred_ids])
            return np.array(all_preds)

        print("  DistilBERT loaded successfully.")
        return _predict_batch
    except Exception as exc:
        print(f"  DistilBERT load failed: {exc}")
        return None


# ---------------------------------------------------------------------------
# Bootstrap Confidence Intervals
# ---------------------------------------------------------------------------

def bootstrap_ci(
    y_true: np.ndarray,
    y_pred: np.ndarray,
    metric_fn: Any,
    n_bootstrap: int = N_BOOTSTRAP,
    alpha: float = 0.05,
    seed: int = RANDOM_STATE,
) -> Tuple[float, float, float]:
    """Compute bootstrap (1−α)% CI for a given metric. Returns (point, lo, hi)."""
    rng = np.random.RandomState(seed)
    n = len(y_true)
    point = metric_fn(y_true, y_pred)
    scores: List[float] = []
    for _ in range(n_bootstrap):
        idx = rng.randint(0, n, size=n)
        scores.append(metric_fn(y_true[idx], y_pred[idx]))
    lo = float(np.percentile(scores, 100 * alpha / 2))
    hi = float(np.percentile(scores, 100 * (1 - alpha / 2)))
    return point, lo, hi


def compute_bootstrap_cis(
    y_true: np.ndarray,
    predictions: Dict[str, np.ndarray],
) -> pd.DataFrame:
    """Compute bootstrap CIs for accuracy and macro-F1 for each model."""
    rows: List[Dict[str, Any]] = []
    for model_name, y_pred in predictions.items():
        print(f"  Bootstrap CI for {model_name} …")
        acc_pt, acc_lo, acc_hi = bootstrap_ci(
            y_true, y_pred, accuracy_score
        )
        f1_fn = lambda yt, yp: f1_score(yt, yp, average="macro", zero_division=0)
        f1_pt, f1_lo, f1_hi = bootstrap_ci(y_true, y_pred, f1_fn)
        rows.append({
            "Model": model_name,
            "Accuracy": acc_pt,
            "Accuracy 95% CI Low": acc_lo,
            "Accuracy 95% CI High": acc_hi,
            "F1 (macro)": f1_pt,
            "F1 (macro) 95% CI Low": f1_lo,
            "F1 (macro) 95% CI High": f1_hi,
        })
    return pd.DataFrame(rows)


# ---------------------------------------------------------------------------
# McNemar's Test
# ---------------------------------------------------------------------------

def mcnemar_test(
    y_true: np.ndarray,
    preds_a: np.ndarray,
    preds_b: np.ndarray,
    name_a: str,
    name_b: str,
) -> Dict[str, Any]:
    """Perform McNemar's test on two classifiers' predictions with effect sizes.

    Constructs the 2×2 contingency table:
        - b: A correct & B wrong
        - c: A wrong & B correct
    Test statistic: (|b − c| − 1)² / (b + c)  (Edwards correction)
    Effect sizes: Accuracy difference (acc_a - acc_b), Odds Ratio (b / c), Cohen's g (|b/(b+c) - 0.5|)
    """
    correct_a = (preds_a == y_true)
    correct_b = (preds_b == y_true)

    b = int(np.sum(correct_a & ~correct_b))  # A right, B wrong
    c = int(np.sum(~correct_a & correct_b))  # A wrong, B right

    acc_a = float(np.mean(correct_a))
    acc_b = float(np.mean(correct_b))
    acc_diff = round(acc_a - acc_b, 4)

    if (b + c) == 0:
        statistic = 0.0
        p_value = 1.0
        cohens_g = 0.0
    else:
        statistic = ((abs(b - c) - 1) ** 2) / (b + c)
        p_value = float(1.0 - chi2_dist.cdf(statistic, df=1))
        cohens_g = round(abs(b / (b + c) - 0.5), 4)

    odds_ratio = round(b / c, 4) if c > 0 else float("inf")

    return {
        "Model A": name_a,
        "Model B": name_b,
        "Accuracy Diff (A-B)": acc_diff,
        "A correct & B wrong (b)": b,
        "A wrong & B correct (c)": c,
        "Odds Ratio (b/c)": odds_ratio,
        "Cohen g": cohens_g,
        "Chi-squared statistic": round(statistic, 4),
        "p-value": round(p_value, 6),
        "raw_p": p_value,
        "Significant (p<0.05)": p_value < 0.05,
    }


def apply_holm_bonferroni(rows: List[Dict[str, Any]], alpha: float = 0.05) -> List[Dict[str, Any]]:
    """Apply Holm-Bonferroni step-down correction across m pairwise p-values."""
    m = len(rows)
    indexed = sorted(enumerate(rows), key=lambda x: x[1]["raw_p"])
    prev_adj = 0.0
    for rank, (orig_idx, row) in enumerate(indexed):
        adj_p = min(1.0, max(prev_adj, row["raw_p"] * (m - rank)))
        prev_adj = adj_p
        rows[orig_idx]["p-value (Holm)"] = round(adj_p, 6)
        rows[orig_idx]["Significant (Holm alpha=0.05)"] = adj_p < alpha
    for row in rows:
        row.pop("raw_p", None)
    return rows


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------

def run_statistical_evaluation() -> None:
    """Execute the full statistical evaluation pipeline."""
    os.makedirs(OUTPUT_DIR, exist_ok=True)

    print("\n=== Statistical Evaluation ===")
    df = load_home_kitchen()

    X_train, X_test, y_train, y_test = train_test_split(
        df["text"], df["sentiment"],
        test_size=0.2, random_state=RANDOM_STATE, stratify=df["sentiment"],
    )
    print(f"  Train: {len(X_train):,}  Test: {len(X_test):,}")

    # TF-IDF -----------------------------------------------------------------
    print("\n--- Building TF-IDF features ---")
    vec = TfidfVectorizer(
        ngram_range=(1, 2), max_features=50_000,
        sublinear_tf=True, strip_accents="unicode",
    )
    Xtr = vec.fit_transform(X_train)
    Xte = vec.transform(X_test)

    # Train LR ---------------------------------------------------------------
    print("  Training Logistic Regression …")
    lr = LogisticRegression(
        max_iter=1000, C=1.0, solver="lbfgs",
        random_state=RANDOM_STATE,
    )
    lr.fit(Xtr, y_train)
    lr_preds = lr.predict(Xte)

    # Train SVM --------------------------------------------------------------
    print("  Training Linear SVM …")
    svm = LinearSVC(max_iter=2000, C=1.0, random_state=RANDOM_STATE)
    svm.fit(Xtr, y_train)
    svm_preds = svm.predict(Xte)

    predictions: Dict[str, np.ndarray] = {
        "Logistic Regression": lr_preds,
        "Linear SVM": svm_preds,
    }

    # DistilBERT predictions --------------------------------------------------
    print("\n--- Loading DistilBERT ---")
    distilbert_predict = try_load_distilbert()
    db_preds: Optional[np.ndarray] = None
    if distilbert_predict is not None:
        db_preds = distilbert_predict(X_test.tolist())
        predictions["DistilBERT"] = db_preds

    # 1. Bootstrap CIs -------------------------------------------------------
    print("\n--- Bootstrap Confidence Intervals (n=1000) ---")
    ci_df = compute_bootstrap_cis(y_test.values, predictions)
    ci_csv = OUTPUT_DIR / "bootstrap_confidence_intervals.csv"
    ci_df.to_csv(ci_csv, index=False)
    print(f"\n  Saved to {ci_csv}")
    print(ci_df.to_string(index=False, float_format="%.4f"))

    # 2. McNemar's tests (all 3 pairs + Holm-Bonferroni) ---------------------
    print("\n--- McNemar's Test (All 3 Pairwise Comparisons + Holm-Bonferroni) ---")
    mcnemar_rows: List[Dict[str, Any]] = []

    pairs = [("Logistic Regression", lr_preds, "Linear SVM", svm_preds)]
    if db_preds is not None:
        pairs.append(("DistilBERT", db_preds, "Logistic Regression", lr_preds))
        pairs.append(("DistilBERT", db_preds, "Linear SVM", svm_preds))

    for name_a, pred_a, name_b, pred_b in pairs:
        mcnemar_rows.append(mcnemar_test(y_test.values, pred_a, pred_b, name_a, name_b))

    mcnemar_rows = apply_holm_bonferroni(mcnemar_rows)

    mcnemar_df = pd.DataFrame(mcnemar_rows)
    mc_csv = OUTPUT_DIR / "mcnemar_test_results.csv"
    mcnemar_df.to_csv(mc_csv, index=False)
    print(f"\n  Saved to {mc_csv}")
    print(mcnemar_df.to_string(index=False))

    # Save consolidated JSON report
    json_path = OUTPUT_DIR / "statistical_results.json"
    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(
            {
                "dataset": "Home & Kitchen (20% stratified test split, N=3000, seed=42)",
                "n_bootstrap": N_BOOTSTRAP,
                "bootstrap_confidence_intervals": ci_df.to_dict(orient="records"),
                "mcnemar_pairwise_holm_bonferroni": mcnemar_rows,
            },
            f,
            indent=2,
        )
    print(f"  Saved JSON summary to {json_path}")

    print("\n=== Statistical evaluation complete ===")


if __name__ == "__main__":
    run_statistical_evaluation()
