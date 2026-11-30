"""
Error Analysis for Sentiment Classification.

Collects misclassifications from available models, categorises them into
interpretable error types (sarcasm, negation, mixed sentiment, ambiguous,
domain-specific, short reviews), provides representative examples, and
generates a summary CSV plus a review-length error distribution chart.
"""

import os
import re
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
from sklearn.metrics import accuracy_score
from sklearn.model_selection import train_test_split
from sklearn.svm import LinearSVC

warnings.filterwarnings("ignore")

# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------
PROJECT_ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = PROJECT_ROOT / "data" / "processed"
MODELS_DIR = PROJECT_ROOT / "models"
OUTPUT_DIR = PROJECT_ROOT / "outputs" / "error_analysis"

RANDOM_STATE = 42
LABEL_ORDER = ["negative", "neutral", "positive"]

# Heuristic patterns used to categorise misclassifications
SARCASM_PATTERNS = re.compile(
    r"\b(yeah right|sure|great job|how wonderful|just what i needed|"
    r"wow|what a surprise|love it\b.*not|not impressed)\b",
    re.IGNORECASE,
)
NEGATION_PATTERNS = re.compile(
    r"\b(not|n't|never|no longer|none|nothing|nowhere|neither|nobody|"
    r"hardly|barely|scarcely|without|don't|doesn't|didn't|won't|"
    r"wouldn't|couldn't|shouldn't|isn't|aren't|wasn't|weren't)\b",
    re.IGNORECASE,
)
MIXED_PATTERNS = re.compile(
    r"\b(but|however|although|though|despite|on the other hand|"
    r"unfortunately|except|nevertheless|yet)\b",
    re.IGNORECASE,
)
DOMAIN_KEYWORDS = re.compile(
    r"\b(watt|amp|voltage|blade|filter|cartridge|motor|seal|gasket|"
    r"thermostat|burner|compressor|suction|rpm|psi|gauge)\b",
    re.IGNORECASE,
)
SHORT_THRESHOLD = 30  # characters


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
# Error categorisation
# ---------------------------------------------------------------------------

def categorise_error(text: str) -> str:
    """Assign a single interpretable error category to a misclassified review."""
    text_len = len(text.strip())

    if text_len <= SHORT_THRESHOLD:
        return "Short Review"
    if SARCASM_PATTERNS.search(text):
        return "Sarcasm / Irony"
    if NEGATION_PATTERNS.search(text):
        return "Negation Handling"
    if MIXED_PATTERNS.search(text):
        return "Mixed Sentiment"
    if DOMAIN_KEYWORDS.search(text):
        return "Domain-Specific Language"
    return "Ambiguous / Other"


def collect_misclassifications(
    texts: np.ndarray,
    y_true: np.ndarray,
    predictions: Dict[str, np.ndarray],
) -> pd.DataFrame:
    """Build a DataFrame of all misclassified samples across models."""
    rows: List[Dict[str, Any]] = []
    for model_name, y_pred in predictions.items():
        mask = y_pred != y_true
        indices = np.where(mask)[0]
        for idx in indices:
            rows.append({
                "Model": model_name,
                "Text": texts[idx],
                "True Label": y_true[idx],
                "Predicted Label": y_pred[idx],
                "Text Length": len(texts[idx]),
                "Error Category": categorise_error(texts[idx]),
            })
    return pd.DataFrame(rows)


def select_representative_examples(
    errors_df: pd.DataFrame,
    n_per_category: int = 5,
) -> pd.DataFrame:
    """Select 3-5 diverse examples per error category, deduplicated across models."""
    examples: List[pd.DataFrame] = []
    for category, grp in errors_df.groupby("Error Category"):
        # Deduplicate by text so we don't repeat the same review from multiple models
        deduped = grp.drop_duplicates(subset="Text")
        sample_n = min(n_per_category, len(deduped))
        if sample_n > 0:
            sampled = deduped.sample(n=sample_n, random_state=RANDOM_STATE)
            examples.append(sampled)
    if examples:
        return pd.concat(examples, ignore_index=True)
    return pd.DataFrame()


# ---------------------------------------------------------------------------
# Visualisation
# ---------------------------------------------------------------------------

def plot_error_by_length(
    errors_df: pd.DataFrame,
    save_path: Path,
) -> None:
    """Plot distribution of errors by review length, faceted by model."""
    models = errors_df["Model"].unique()
    n_models = len(models)
    fig, axes = plt.subplots(1, max(n_models, 1), figsize=(6 * max(n_models, 1), 5), squeeze=False)
    axes = axes.flatten()

    for idx, model_name in enumerate(models):
        ax = axes[idx]
        sub = errors_df[errors_df["Model"] == model_name]
        categories = sub["Error Category"].unique()
        for cat in sorted(categories):
            cat_data = sub[sub["Error Category"] == cat]["Text Length"]
            ax.hist(cat_data, bins=30, alpha=0.5, label=cat)
        ax.set_title(f"{model_name} Errors by Length", fontsize=10)
        ax.set_xlabel("Review Length (chars)")
        ax.set_ylabel("Count")
        ax.legend(fontsize=6, loc="upper right")
        ax.grid(alpha=0.3)

    for idx in range(n_models, len(axes)):
        axes[idx].axis("off")

    plt.tight_layout()
    plt.savefig(save_path, dpi=150, bbox_inches="tight")
    plt.close(fig)
    print(f"  Chart saved to {save_path}")


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------

def run_error_analysis() -> None:
    """Execute the full error analysis pipeline."""
    os.makedirs(OUTPUT_DIR, exist_ok=True)

    print("\n=== Error Analysis ===")
    df = load_home_kitchen()

    X_train, X_test, y_train, y_test = train_test_split(
        df["text"], df["sentiment"],
        test_size=0.2, random_state=RANDOM_STATE, stratify=df["sentiment"],
    )
    print(f"  Train: {len(X_train):,}  Test: {len(X_test):,}")

    # Build TF-IDF features --------------------------------------------------
    print("\n--- Building TF-IDF features ---")
    vec = TfidfVectorizer(
        ngram_range=(1, 2), max_features=50_000,
        sublinear_tf=True, strip_accents="unicode",
    )
    Xtr = vec.fit_transform(X_train)
    Xte = vec.transform(X_test)

    predictions: Dict[str, np.ndarray] = {}

    # Train LR ---------------------------------------------------------------
    try:
        print("  Training Logistic Regression …")
        lr = LogisticRegression(
            max_iter=1000, C=1.0, solver="lbfgs",
            random_state=RANDOM_STATE,
        )
        lr.fit(Xtr, y_train)
        lr_preds = lr.predict(Xte)
        predictions["Logistic Regression"] = lr_preds
        print(f"    Accuracy: {accuracy_score(y_test, lr_preds):.4f}")
    except Exception as exc:
        print(f"  Logistic Regression skipped: {exc}")

    # Train SVM --------------------------------------------------------------
    try:
        print("  Training Linear SVM …")
        svm = LinearSVC(max_iter=2000, C=1.0, random_state=RANDOM_STATE)
        svm.fit(Xtr, y_train)
        svm_preds = svm.predict(Xte)
        predictions["Linear SVM"] = svm_preds
        print(f"    Accuracy: {accuracy_score(y_test, svm_preds):.4f}")
    except Exception as exc:
        print(f"  Linear SVM skipped: {exc}")

    # DistilBERT predictions --------------------------------------------------
    print("\n--- Loading DistilBERT ---")
    distilbert_predict = try_load_distilbert()
    if distilbert_predict is not None:
        db_preds = distilbert_predict(X_test.tolist())
        predictions["DistilBERT"] = db_preds
        print(f"    Accuracy: {accuracy_score(y_test, db_preds):.4f}")

    if not predictions:
        print("  No models available – cannot perform error analysis.")
        return

    # Collect & categorise misclassifications --------------------------------
    print("\n--- Collecting misclassifications ---")
    texts_arr = X_test.values
    y_true_arr = y_test.values

    errors_df = collect_misclassifications(texts_arr, y_true_arr, predictions)
    print(f"  Total misclassifications: {len(errors_df):,}")

    # Summary per category per model
    summary = (
        errors_df
        .groupby(["Model", "Error Category"])
        .agg(
            Count=("Text", "size"),
            Avg_Length=("Text Length", "mean"),
        )
        .reset_index()
    )
    summary["Avg_Length"] = summary["Avg_Length"].round(1)

    # Also add the true→predicted confusion breakdown
    confusion_summary = (
        errors_df
        .groupby(["Model", "Error Category", "True Label", "Predicted Label"])
        .size()
        .reset_index(name="Count")
    )

    # Save summary CSV -------------------------------------------------------
    summary_csv = OUTPUT_DIR / "misclassification_summary.csv"
    summary.to_csv(summary_csv, index=False)
    print(f"\n  Summary saved to {summary_csv}")
    print(summary.to_string(index=False))

    # Save detailed confusion CSV
    confusion_csv = OUTPUT_DIR / "misclassification_confusion_detail.csv"
    confusion_summary.to_csv(confusion_csv, index=False)
    print(f"  Detailed confusion saved to {confusion_csv}")

    # Representative examples ------------------------------------------------
    print("\n--- Representative examples per error category ---")
    examples = select_representative_examples(errors_df, n_per_category=5)
    if not examples.empty:
        examples_csv = OUTPUT_DIR / "representative_error_examples.csv"
        examples.to_csv(examples_csv, index=False)
        print(f"  Examples saved to {examples_csv}")
        for cat in sorted(examples["Error Category"].unique()):
            cat_df = examples[examples["Error Category"] == cat]
            print(f"\n  [{cat}] ({len(cat_df)} examples)")
            for _, row in cat_df.head(3).iterrows():
                snippet = row["Text"][:100] + ("…" if len(row["Text"]) > 100 else "")
                print(f"    True={row['True Label']} → Pred={row['Predicted Label']}  "
                      f"| {snippet}")

    # Plot error by length ---------------------------------------------------
    print("\n--- Generating error-by-length chart ---")
    plot_error_by_length(errors_df, OUTPUT_DIR / "error_by_length.png")

    print("\n=== Error analysis complete ===")


if __name__ == "__main__":
    run_error_analysis()
