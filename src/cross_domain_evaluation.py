"""
Cross-Domain Sentiment Evaluation Pipeline.

Trains TF-IDF + LR/SVM models within each domain and across domain pairs,
evaluates DistilBERT (pre-trained, no retraining) on every test set, and
produces a consolidated metrics CSV plus confusion-matrix visualisations.
"""

import os
import sys
import warnings
from itertools import product as iter_product
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
)
from sklearn.model_selection import train_test_split
from sklearn.svm import LinearSVC

warnings.filterwarnings("ignore")

# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------
PROJECT_ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = PROJECT_ROOT / "data" / "processed"
MODELS_DIR = PROJECT_ROOT / "models"
OUTPUT_DIR = PROJECT_ROOT / "outputs" / "cross_domain"

DOMAIN_FILES: Dict[str, str] = {
    "Home & Kitchen": "home_kitchen_balanced.csv",
    "Appliances": "appliances_balanced.csv",
    "Sports & Outdoors": "sports_outdoors_balanced.csv",
}

RANDOM_STATE = 42
TFIDF_MAX_FEATURES = 50_000
LABEL_ORDER = ["negative", "neutral", "positive"]


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def load_domain_data(name: str, filename: str) -> pd.DataFrame:
    """Load a balanced domain CSV and return it with validated columns."""
    path = DATA_DIR / filename
    if not path.exists():
        raise FileNotFoundError(f"Dataset not found: {path}")
    df = pd.read_csv(path)
    if "text" not in df.columns or "sentiment" not in df.columns:
        raise ValueError(f"Dataset {name} missing required columns (text, sentiment)")
    df["text"] = df["text"].fillna("").astype(str)
    df["sentiment"] = df["sentiment"].astype(str).str.lower().str.strip()
    print(f"  Loaded {name}: {len(df):,} rows  "
          f"({df['sentiment'].value_counts().to_dict()})")
    return df


def build_tfidf_vectorizer(
    texts: pd.Series,
    max_features: int = TFIDF_MAX_FEATURES,
) -> TfidfVectorizer:
    """Fit a TF-IDF vectorizer (unigram + bigram) on *texts*."""
    vec = TfidfVectorizer(
        ngram_range=(1, 2),
        max_features=max_features,
        sublinear_tf=True,
        strip_accents="unicode",
    )
    vec.fit(texts)
    return vec


def train_and_evaluate(
    X_train: Any,
    y_train: np.ndarray,
    X_test: Any,
    y_test: np.ndarray,
    model_type: str = "LR",
) -> Tuple[Any, np.ndarray, Dict[str, float]]:
    """Train a classifier and return (model, predictions, metrics_dict)."""
    if model_type == "LR":
        clf = LogisticRegression(
            max_iter=1000, C=1.0, solver="lbfgs",
            random_state=RANDOM_STATE,
        )
    else:
        clf = LinearSVC(max_iter=2000, C=1.0, random_state=RANDOM_STATE)

    clf.fit(X_train, y_train)
    preds = clf.predict(X_test)

    metrics = compute_metrics(y_test, preds)
    return clf, preds, metrics


def compute_metrics(y_true: np.ndarray, y_pred: np.ndarray) -> Dict[str, float]:
    """Compute standard classification metrics."""
    return {
        "Accuracy": accuracy_score(y_true, y_pred),
        "Precision (macro)": precision_score(y_true, y_pred, average="macro", zero_division=0),
        "Recall (macro)": recall_score(y_true, y_pred, average="macro", zero_division=0),
        "F1 (macro)": f1_score(y_true, y_pred, average="macro", zero_division=0),
        "F1 (weighted)": f1_score(y_true, y_pred, average="weighted", zero_division=0),
    }


def try_load_distilbert() -> Optional[Any]:
    """Attempt to load the saved DistilBERT model and return a predictor-like callable."""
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
                    batch,
                    return_tensors="pt",
                    truncation=True,
                    padding=True,
                    max_length=128,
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
# Confusion-matrix visualisation
# ---------------------------------------------------------------------------

def plot_confusion_matrices(
    cm_data: List[Tuple[str, np.ndarray]],
    save_path: Path,
) -> None:
    """Plot a grid of confusion matrices and save to *save_path*."""
    n = len(cm_data)
    if n == 0:
        return
    ncols = min(3, n)
    nrows = (n + ncols - 1) // ncols
    fig, axes = plt.subplots(nrows, ncols, figsize=(6 * ncols, 5 * nrows))
    if nrows * ncols == 1:
        axes = np.array([axes])
    axes = axes.flatten()

    for idx, (title, cm) in enumerate(cm_data):
        ax = axes[idx]
        im = ax.imshow(cm, interpolation="nearest", cmap=plt.cm.Blues)
        ax.set_title(title, fontsize=9)
        ax.set_xlabel("Predicted")
        ax.set_ylabel("True")
        ticks = range(len(LABEL_ORDER))
        ax.set_xticks(ticks)
        ax.set_xticklabels(LABEL_ORDER, fontsize=7, rotation=45)
        ax.set_yticks(ticks)
        ax.set_yticklabels(LABEL_ORDER, fontsize=7)
        # Annotate cells
        thresh = cm.max() / 2.0
        for i in range(cm.shape[0]):
            for j in range(cm.shape[1]):
                ax.text(
                    j, i, f"{cm[i, j]}",
                    ha="center", va="center",
                    color="white" if cm[i, j] > thresh else "black",
                    fontsize=7,
                )

    for idx in range(n, len(axes)):
        axes[idx].axis("off")

    plt.tight_layout()
    plt.savefig(save_path, dpi=150, bbox_inches="tight")
    plt.close(fig)
    print(f"  Confusion matrices saved to {save_path}")


# ---------------------------------------------------------------------------
# Main evaluation logic
# ---------------------------------------------------------------------------

def run_cross_domain_evaluation() -> None:
    """Execute full cross-domain evaluation pipeline."""
    os.makedirs(OUTPUT_DIR, exist_ok=True)

    # 1. Load datasets -------------------------------------------------------
    print("\n=== Loading datasets ===")
    domains: Dict[str, pd.DataFrame] = {}
    for name, fname in DOMAIN_FILES.items():
        try:
            domains[name] = load_domain_data(name, fname)
        except FileNotFoundError as exc:
            print(f"  SKIP {name}: {exc}")

    if len(domains) < 2:
        print("Need at least 2 domains for cross-domain evaluation. Exiting.")
        return

    # 2. Try loading DistilBERT ----------------------------------------------
    print("\n=== Loading DistilBERT ===")
    distilbert_predict = try_load_distilbert()

    # 3. Evaluate each scenario ----------------------------------------------
    all_metrics: List[Dict[str, Any]] = []
    cm_plots: List[Tuple[str, np.ndarray]] = []
    report_blocks: List[str] = []
    preds_dir = OUTPUT_DIR / "predictions"
    os.makedirs(preds_dir, exist_ok=True)
    domain_names = list(domains.keys())

    # -- Within-domain (80 / 20 stratified split) ----------------------------
    print("\n=== Within-domain evaluations ===")
    for domain_name in domain_names:
        df = domains[domain_name]
        X_train, X_test, y_train, y_test = train_test_split(
            df["text"], df["sentiment"],
            test_size=0.2, random_state=RANDOM_STATE, stratify=df["sentiment"],
        )
        vec = build_tfidf_vectorizer(X_train)
        Xtr = vec.transform(X_train)
        Xte = vec.transform(X_test)
        safe_dom = domain_name.lower().replace(" & ", "_").replace(" ", "_")

        for model_type in ("LR", "SVM"):
            label = f"Within-{domain_name} ({model_type})"
            print(f"  {label} …")
            _, preds, metrics = train_and_evaluate(Xtr, y_train.values, Xte, y_test.values, model_type)
            row = {"Scenario": label, "Setting": "In-Domain", "Train": domain_name, "Test": domain_name, "Model": model_type, "Test_N": len(y_test)}
            row.update(metrics)
            all_metrics.append(row)
            cm = confusion_matrix(y_test, preds, labels=LABEL_ORDER)
            cm_plots.append((label, cm))
            report_blocks.append(f"=== {label} (N={len(y_test)}) ===\n" + classification_report(y_test, preds, labels=LABEL_ORDER, digits=4, zero_division=0))
            pd.DataFrame({"text": X_test.values, "y_true": y_test.values, "y_pred": preds}).to_csv(
                preds_dir / f"within_{safe_dom}_{model_type.lower()}.csv", index=False
            )

        # DistilBERT on within-domain held-out test set (only valid for Home & Kitchen; other domains are zero-shot transfer)
        if distilbert_predict is not None:
            setting = "In-Domain" if domain_name == "Home & Kitchen" else "Cross-Domain (Zero-Shot)"
            train_src = "Home & Kitchen (80% split)" if domain_name == "Home & Kitchen" else "Home & Kitchen (pretrained)"
            label = f"Within-{domain_name} (DistilBERT)" if domain_name == "Home & Kitchen" else f"Home & Kitchen → {domain_name} (DistilBERT 20%-split)"
            print(f"  {label} …")
            preds = distilbert_predict(X_test.tolist())
            metrics = compute_metrics(y_test.values, preds)
            row = {"Scenario": label, "Setting": setting, "Train": train_src, "Test": domain_name, "Model": "DistilBERT", "Test_N": len(y_test)}
            row.update(metrics)
            all_metrics.append(row)
            cm = confusion_matrix(y_test, preds, labels=LABEL_ORDER)
            cm_plots.append((label, cm))
            report_blocks.append(f"=== {label} (N={len(y_test)}) ===\n" + classification_report(y_test, preds, labels=LABEL_ORDER, digits=4, zero_division=0))
            pd.DataFrame({"text": X_test.values, "y_true": y_test.values, "y_pred": preds}).to_csv(
                preds_dir / f"eval_{safe_dom}_distilbert.csv", index=False
            )

    # -- Cross-domain (train A → test B, strict overlap-free) ---------------
    print("\n=== Cross-domain evaluations (strict overlap-free) ===")
    for src, tgt in iter_product(domain_names, repeat=2):
        if src == tgt:
            continue
        df_src = domains[src]
        df_tgt = domains[tgt]
        src_texts = set(df_src["text"].tolist())
        df_tgt_clean = df_tgt[~df_tgt["text"].isin(src_texts)].reset_index(drop=True)
        excluded = len(df_tgt) - len(df_tgt_clean)
        print(f"  {src} → {tgt}: excluded {excluded} overlapping texts (remaining N={len(df_tgt_clean):,})")

        vec = build_tfidf_vectorizer(df_src["text"])
        Xtr = vec.transform(df_src["text"])
        Xte = vec.transform(df_tgt_clean["text"])
        safe_pair = f"{src}_to_{tgt}".lower().replace(" & ", "_").replace(" ", "_")

        for model_type in ("LR", "SVM"):
            label = f"{src} → {tgt} ({model_type})"
            print(f"  {label} …")
            _, preds, metrics = train_and_evaluate(
                Xtr, df_src["sentiment"].values,
                Xte, df_tgt_clean["sentiment"].values,
                model_type,
            )
            row = {"Scenario": label, "Setting": "Cross-Domain", "Train": src, "Test": tgt, "Model": model_type, "Test_N": len(df_tgt_clean)}
            row.update(metrics)
            all_metrics.append(row)
            cm = confusion_matrix(df_tgt_clean["sentiment"], preds, labels=LABEL_ORDER)
            cm_plots.append((label, cm))
            report_blocks.append(f"=== {label} (N={len(df_tgt_clean)}) ===\n" + classification_report(df_tgt_clean["sentiment"], preds, labels=LABEL_ORDER, digits=4, zero_division=0))
            pd.DataFrame({"text": df_tgt_clean["text"].values, "y_true": df_tgt_clean["sentiment"].values, "y_pred": preds}).to_csv(
                preds_dir / f"cross_{safe_pair}_{model_type.lower()}.csv", index=False
            )

    # 4. Save results --------------------------------------------------------
    metrics_df = pd.DataFrame(all_metrics)
    csv_path = OUTPUT_DIR / "cross_domain_metrics.csv"
    metrics_df.to_csv(csv_path, index=False)
    print(f"\n  Metrics saved to {csv_path}")

    reports_path = OUTPUT_DIR / "classification_reports.txt"
    reports_path.write_text("\n".join(report_blocks), encoding="utf-8")
    print(f"  Classification reports saved to {reports_path}")

    print("\n=== Cross-Domain Metrics Summary ===")
    print(metrics_df.to_string(index=False, float_format="%.4f"))

    # 5. Plot confusion matrices ---------------------------------------------
    plot_confusion_matrices(cm_plots, OUTPUT_DIR / "confusion_matrices_cross_domain.png")

    print("\n=== Cross-domain evaluation complete ===")


# ---------------------------------------------------------------------------
# Entry-point
# ---------------------------------------------------------------------------
if __name__ == "__main__":
    run_cross_domain_evaluation()
