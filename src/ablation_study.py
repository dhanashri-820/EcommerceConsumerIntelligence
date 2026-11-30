"""
Ablation Study for Sentiment Classification.

Systematically varies:
  - TF-IDF n-gram range (unigram vs unigram+bigram)
  - TF-IDF max_features (10 000, 30 000, 50 000)
  - Classifier type (Logistic Regression vs Linear SVM)
  - Lowercasing (on / off)
  - DistilBERT vs best traditional model

Results are written to outputs/ablation/ as a CSV and a comparison bar chart.
"""

import os
import sys
import warnings
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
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
OUTPUT_DIR = PROJECT_ROOT / "outputs" / "ablation"

RANDOM_STATE = 42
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


def evaluate(y_true: np.ndarray, y_pred: np.ndarray) -> Dict[str, float]:
    """Return accuracy and macro / weighted F1."""
    return {
        "Accuracy": accuracy_score(y_true, y_pred),
        "F1 (macro)": f1_score(y_true, y_pred, average="macro", zero_division=0),
        "F1 (weighted)": f1_score(y_true, y_pred, average="weighted", zero_division=0),
    }


# ---------------------------------------------------------------------------
# Ablation experiments
# ---------------------------------------------------------------------------

def run_tfidf_ablation(
    X_train: pd.Series,
    y_train: np.ndarray,
    X_test: pd.Series,
    y_test: np.ndarray,
) -> List[Dict[str, Any]]:
    """Run all TF-IDF / classifier ablations and return a list of result rows."""
    results: List[Dict[str, Any]] = []
    ngram_configs = {"unigram": (1, 1), "unigram+bigram": (1, 2)}
    max_features_list = [10_000, 30_000, 50_000]
    model_types = {"LR": LogisticRegression, "SVM": LinearSVC}
    lowercase_opts = [True, False]

    total = len(ngram_configs) * len(max_features_list) * len(model_types) * len(lowercase_opts)
    counter = 0

    for ngram_label, ngram_range in ngram_configs.items():
        for max_feat in max_features_list:
            for lower in lowercase_opts:
                # Build TF-IDF
                vec = TfidfVectorizer(
                    ngram_range=ngram_range,
                    max_features=max_feat,
                    sublinear_tf=True,
                    strip_accents="unicode",
                    lowercase=lower,
                )
                Xtr = vec.fit_transform(X_train)
                Xte = vec.transform(X_test)

                for model_label, model_cls in model_types.items():
                    counter += 1
                    config_name = (
                        f"{ngram_label} | max_feat={max_feat} | "
                        f"lower={lower} | {model_label}"
                    )
                    print(f"  [{counter}/{total}] {config_name}")

                    if model_label == "LR":
                        clf = model_cls(
                            max_iter=1000, C=1.0, solver="lbfgs",
                            random_state=RANDOM_STATE,
                        )
                    else:
                        clf = model_cls(max_iter=2000, C=1.0, random_state=RANDOM_STATE)

                    clf.fit(Xtr, y_train)
                    preds = clf.predict(Xte)
                    metrics = evaluate(y_test, preds)

                    row: Dict[str, Any] = {
                        "N-gram": ngram_label,
                        "max_features": max_feat,
                        "Lowercase": lower,
                        "Classifier": model_label,
                    }
                    row.update(metrics)
                    results.append(row)

    return results


# ---------------------------------------------------------------------------
# Visualisation
# ---------------------------------------------------------------------------

def plot_ablation_comparison(
    df: pd.DataFrame,
    distilbert_metrics: Optional[Dict[str, float]],
    save_path: Path,
) -> None:
    """Create a grouped bar chart comparing ablation configurations."""
    fig, axes = plt.subplots(1, 2, figsize=(16, 7))

    # -- Panel 1: F1 (macro) by n-gram + classifier, grouped by max_features --
    ax1 = axes[0]
    for (ngram, clf), grp in df.groupby(["N-gram", "Classifier"]):
        # Only lowercase=True subset to keep the chart readable
        sub = grp[grp["Lowercase"] == True].sort_values("max_features")
        label = f"{ngram} / {clf}"
        ax1.plot(sub["max_features"].astype(str), sub["F1 (macro)"], marker="o", label=label)

    if distilbert_metrics is not None:
        ax1.axhline(distilbert_metrics["F1 (macro)"], color="red", ls="--", label="DistilBERT")
    ax1.set_title("Macro F1 by TF-IDF Config (lowercase=True)")
    ax1.set_xlabel("max_features")
    ax1.set_ylabel("F1 (macro)")
    ax1.legend(fontsize=7)
    ax1.grid(alpha=0.3)

    # -- Panel 2: Accuracy with/without lowercase for best max_features ------
    ax2 = axes[1]
    best_mf = df.loc[df["F1 (macro)"].idxmax(), "max_features"]
    sub = df[df["max_features"] == best_mf].copy()
    sub["Config"] = sub["N-gram"] + " / " + sub["Classifier"]
    pivot = sub.pivot_table(index="Config", columns="Lowercase", values="Accuracy")
    pivot.plot(kind="bar", ax=ax2)
    if distilbert_metrics is not None:
        ax2.axhline(distilbert_metrics["Accuracy"], color="red", ls="--", label="DistilBERT")
    ax2.set_title(f"Accuracy ± Lowercasing (max_features={best_mf})")
    ax2.set_ylabel("Accuracy")
    ax2.legend(fontsize=7)
    ax2.grid(alpha=0.3)
    ax2.tick_params(axis="x", rotation=30)

    plt.tight_layout()
    plt.savefig(save_path, dpi=150, bbox_inches="tight")
    plt.close(fig)
    print(f"  Chart saved to {save_path}")


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------

def run_ablation_study() -> None:
    """Execute the full ablation study pipeline."""
    os.makedirs(OUTPUT_DIR, exist_ok=True)

    print("\n=== Ablation Study ===")
    df = load_home_kitchen()

    X_train, X_test, y_train, y_test = train_test_split(
        df["text"], df["sentiment"],
        test_size=0.2, random_state=RANDOM_STATE, stratify=df["sentiment"],
    )
    print(f"  Train: {len(X_train):,}  Test: {len(X_test):,}")

    # TF-IDF / Classifier ablations ------------------------------------------
    print("\n--- TF-IDF + Classifier ablations ---")
    results = run_tfidf_ablation(X_train, y_train.values, X_test, y_test.values)

    # DistilBERT comparison --------------------------------------------------
    print("\n--- DistilBERT evaluation ---")
    distilbert_predict = try_load_distilbert()
    distilbert_metrics: Optional[Dict[str, float]] = None
    if distilbert_predict is not None:
        preds = distilbert_predict(X_test.tolist())
        distilbert_metrics = evaluate(y_test.values, preds)
        db_row: Dict[str, Any] = {
            "N-gram": "n/a",
            "max_features": "n/a",
            "Lowercase": "n/a",
            "Classifier": "DistilBERT",
        }
        db_row.update(distilbert_metrics)
        results.append(db_row)
        print(f"  DistilBERT -> {distilbert_metrics}")

    # Save CSV ---------------------------------------------------------------
    results_df = pd.DataFrame(results)
    csv_path = OUTPUT_DIR / "ablation_results.csv"
    results_df.to_csv(csv_path, index=False)
    print(f"\n  Results saved to {csv_path}")

    print("\n=== Ablation Results ===")
    print(results_df.to_string(index=False, float_format="%.4f"))

    # Plot -------------------------------------------------------------------
    tfidf_df = results_df[results_df["Classifier"] != "DistilBERT"].copy()
    tfidf_df["max_features"] = tfidf_df["max_features"].astype(int)
    plot_ablation_comparison(tfidf_df, distilbert_metrics, OUTPUT_DIR / "ablation_comparison.png")

    # Highlight best traditional vs DistilBERT --------------------------------
    best_trad = tfidf_df.loc[tfidf_df["F1 (macro)"].idxmax()]
    print(f"\n  Best traditional config: {best_trad['N-gram']} | "
          f"max_feat={best_trad['max_features']} | "
          f"lower={best_trad['Lowercase']} | {best_trad['Classifier']} "
          f"→ Macro-F1 = {best_trad['F1 (macro)']:.4f}")
    if distilbert_metrics:
        print(f"  DistilBERT Macro-F1 = {distilbert_metrics['F1 (macro)']:.4f}")

    print("\n=== Ablation study complete ===")


if __name__ == "__main__":
    run_ablation_study()
