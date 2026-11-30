"""
Generates all publication-quality research figures from actual experimental outputs
into outputs/research_figures/ and architecture/data-flow diagrams into research/figures/.
"""

import json
from pathlib import Path
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import matplotlib.patches as patches
import numpy as np
import pandas as pd
from sklearn.metrics import confusion_matrix

PROJECT_ROOT = Path(__file__).resolve().parent.parent
RES_FIG_DIR = PROJECT_ROOT / "outputs" / "research_figures"
ARCH_FIG_DIR = PROJECT_ROOT / "research" / "figures"
RES_FIG_DIR.mkdir(parents=True, exist_ok=True)
ARCH_FIG_DIR.mkdir(parents=True, exist_ok=True)

plt.rcParams.update({
    "font.size": 10,
    "axes.titlesize": 12,
    "axes.titleweight": "bold",
    "axes.labelsize": 10,
    "figure.facecolor": "white",
    "axes.facecolor": "#fafbfe",
    "axes.grid": True,
    "grid.alpha": 0.3,
})


def fig1_model_comparison(cd_df: pd.DataFrame) -> None:
    hk = cd_df[(cd_df["Test"] == "Home & Kitchen") & (cd_df["Setting"] == "In-Domain")].copy()
    models = hk["Model"].tolist()
    acc = hk["Accuracy"].tolist()
    f1 = hk["F1 (macro)"].tolist()

    x = np.arange(len(models))
    w = 0.35
    fig, ax = plt.subplots(figsize=(8, 5))
    b1 = ax.bar(x - w / 2, acc, w, label="Accuracy", color="#5965df")
    b2 = ax.bar(x + w / 2, f1, w, label="Macro F1", color="#10a879")

    for bars in (b1, b2):
        for bar in bars:
            h = bar.get_height()
            ax.annotate(f"{h:.3f}", xy=(bar.get_x() + bar.get_width() / 2, h),
                        xytext=(0, 4), textcoords="offset points", ha="center", fontsize=9, fontweight="bold")

    ax.set_xticks(x)
    ax.set_xticklabels(models)
    ax.set_ylim(0.5, 0.88)
    ax.set_ylabel("Score")
    ax.set_title("Within-Domain Model Performance Comparison (Home & Kitchen, N=3,000)")
    ax.legend()
    plt.tight_layout()
    fig.savefig(RES_FIG_DIR / "01_model_comparison.png", dpi=200)
    plt.close(fig)


def fig2_cross_domain_heatmap(cd_df: pd.DataFrame) -> None:
    domains = ["Home & Kitchen", "Appliances", "Sports & Outdoors"]
    fig, axes = plt.subplots(1, 2, figsize=(12, 5))

    for ax, model in zip(axes, ["LR", "SVM"]):
        mat = np.zeros((3, 3))
        for i, src in enumerate(domains):
            for j, tgt in enumerate(domains):
                sub = cd_df[(cd_df["Train"] == src) & (cd_df["Test"] == tgt) & (cd_df["Model"] == model)]
                if not sub.empty:
                    mat[i, j] = sub["Accuracy"].iloc[0]

        im = ax.imshow(mat, cmap="YlGnBu", vmin=0.60, vmax=0.76)
        ax.set_xticks(range(3))
        ax.set_yticks(range(3))
        ax.set_xticklabels(domains, rotation=20, ha="right", fontsize=9)
        ax.set_yticklabels(domains, fontsize=9)
        ax.set_xlabel("Target Test Domain")
        ax.set_ylabel("Source Training Domain")
        ax.set_title(f"Cross-Domain Accuracy Heatmap ({model})")

        for i in range(3):
            for j in range(3):
                val = mat[i, j]
                ax.text(j, i, f"{val*100:.2f}%", ha="center", va="center",
                        color="white" if val > 0.69 else "#172033", fontweight="bold", fontsize=10)

    fig.colorbar(im, ax=axes.ravel().tolist(), shrink=0.8, label="Accuracy")
    plt.suptitle("In-Domain vs. Strict Overlap-Free Cross-Domain Accuracy", fontweight="bold", y=1.02)
    plt.savefig(RES_FIG_DIR / "02_cross_domain_heatmap.png", dpi=200, bbox_inches="tight")
    plt.close(fig)


def fig3_confusion_matrices() -> None:
    preds_dir = PROJECT_ROOT / "outputs" / "cross_domain" / "predictions"
    files = [
        ("Logistic Regression", preds_dir / "within_home_kitchen_lr.csv"),
        ("Linear SVM", preds_dir / "within_home_kitchen_svm.csv"),
        ("DistilBERT", preds_dir / "eval_home_kitchen_distilbert.csv"),
    ]
    labels = ["negative", "neutral", "positive"]
    fig, axes = plt.subplots(1, 3, figsize=(14, 4.5))

    for ax, (title, fpath) in zip(axes, files):
        df = pd.read_csv(fpath)
        cm = confusion_matrix(df["y_true"], df["y_pred"], labels=labels)
        im = ax.imshow(cm, cmap="Blues")
        ax.set_title(f"{title} (N={len(df):,})")
        ax.set_xticks(range(3))
        ax.set_yticks(range(3))
        ax.set_xticklabels(["Neg", "Neu", "Pos"])
        ax.set_yticklabels(["Neg", "Neu", "Pos"])
        ax.set_xlabel("Predicted")
        ax.set_ylabel("True")
        thresh = cm.max() / 2.0
        for i in range(3):
            for j in range(3):
                ax.text(j, i, f"{cm[i, j]}", ha="center", va="center",
                        color="white" if cm[i, j] > thresh else "black", fontweight="bold")

    plt.suptitle("Confusion Matrices — Home & Kitchen Held-Out Test Split", fontweight="bold")
    plt.tight_layout()
    fig.savefig(RES_FIG_DIR / "03_confusion_matrices.png", dpi=200)
    plt.close(fig)


def fig4_aspect_f1() -> None:
    absa_df = pd.read_csv(PROJECT_ROOT / "outputs" / "absa_evaluation" / "absa_per_aspect_report.csv")
    x = np.arange(len(absa_df))
    w = 0.25
    fig, ax = plt.subplots(figsize=(10, 5))
    ax.bar(x - w, absa_df["detection_precision"], w, label="Detection Precision", color="#5965df")
    ax.bar(x, absa_df["detection_recall"], w, label="Detection Recall", color="#f3a712")
    ax.bar(x + w, absa_df["detection_f1"], w, label="Detection F1", color="#10a879")

    for i, f1_val in enumerate(absa_df["detection_f1"]):
        ax.text(i + w, f1_val + 0.015, f"{f1_val:.2f}", ha="center", fontsize=8, fontweight="bold")

    ax.set_xticks(x)
    ax.set_xticklabels(absa_df["aspect"])
    ax.set_ylim(0, 1.15)
    ax.set_ylabel("Score")
    ax.set_title("Per-Aspect Detection Precision, Recall & F1 (50-Review Benchmark)")
    ax.legend()
    plt.tight_layout()
    fig.savefig(RES_FIG_DIR / "04_aspect_f1_comparison.png", dpi=200)
    plt.close(fig)


def fig5_sentiment_distribution() -> None:
    domains = [
        ("Home & Kitchen", "home_kitchen_balanced.csv"),
        ("Appliances", "appliances_balanced.csv"),
        ("Sports & Outdoors", "sports_outdoors_balanced.csv"),
    ]
    counts = {"negative": [], "neutral": [], "positive": []}
    for _, fname in domains:
        df = pd.read_csv(PROJECT_ROOT / "data" / "processed" / fname)
        vc = df["sentiment"].str.lower().value_counts()
        for k in counts:
            counts[k].append(int(vc.get(k, 0)))

    x = np.arange(len(domains))
    w = 0.25
    fig, ax = plt.subplots(figsize=(9, 4.8))
    ax.bar(x - w, counts["negative"], w, label="Negative", color="#e45b70")
    ax.bar(x, counts["neutral"], w, label="Neutral", color="#f3a712")
    ax.bar(x + w, counts["positive"], w, label="Positive", color="#10a879")
    ax.set_xticks(x)
    ax.set_xticklabels([d[0] for d in domains])
    ax.set_ylim(0, 6200)
    ax.set_ylabel("Review Count")
    ax.set_title("Balanced Multi-Domain Sentiment Distribution (45,000 Total Reviews)")
    ax.legend()
    plt.tight_layout()
    fig.savefig(RES_FIG_DIR / "05_sentiment_distribution.png", dpi=200)
    plt.close(fig)


def fig6_bootstrap_ci() -> None:
    ci_df = pd.read_csv(PROJECT_ROOT / "outputs" / "statistical" / "bootstrap_confidence_intervals.csv")
    models = ci_df["Model"].tolist()
    y = np.arange(len(models))

    fig, ax = plt.subplots(figsize=(9, 4.5))
    acc = ci_df["Accuracy"].values
    acc_err = np.vstack([acc - ci_df["Accuracy 95% CI Low"].values, ci_df["Accuracy 95% CI High"].values - acc])
    f1 = ci_df["F1 (macro)"].values
    f1_err = np.vstack([f1 - ci_df["F1 (macro) 95% CI Low"].values, ci_df["F1 (macro) 95% CI High"].values - f1])

    ax.errorbar(acc, y + 0.12, xerr=acc_err, fmt="o", capsize=5, label="Accuracy (95% CI)", color="#5965df", lw=2)
    ax.errorbar(f1, y - 0.12, xerr=f1_err, fmt="s", capsize=5, label="Macro F1 (95% CI)", color="#10a879", lw=2)

    for i in range(len(models)):
        ax.text(acc[i], y[i] + 0.22, f"{acc[i]:.4f}", ha="center", fontsize=8, color="#5965df", fontweight="bold")
        ax.text(f1[i], y[i] - 0.30, f"{f1[i]:.4f}", ha="center", fontsize=8, color="#10a879", fontweight="bold")

    ax.set_yticks(y)
    ax.set_yticklabels(models)
    ax.set_xlim(0.68, 0.80)
    ax.set_xlabel("Score (n=1,000 Bootstrap Resamples, N=3,000 Test Reviews)")
    ax.set_title("95% Bootstrap Confidence Intervals — Home & Kitchen Test Set")
    ax.legend(loc="lower right")
    plt.tight_layout()
    fig.savefig(RES_FIG_DIR / "06_bootstrap_confidence_intervals.png", dpi=200)
    plt.close(fig)


def fig7_domain_generalization(cd_df: pd.DataFrame) -> None:
    models = ["LR", "SVM", "DistilBERT"]
    in_means, cross_means = [], []
    for m in models:
        in_sub = cd_df[(cd_df["Model"] == m) & (cd_df["Setting"] == "In-Domain")]
        cr_sub = cd_df[(cd_df["Model"] == m) & (cd_df["Setting"].str.startswith("Cross-Domain"))]
        in_means.append(in_sub["Accuracy"].mean())
        cross_means.append(cr_sub["Accuracy"].mean())

    x = np.arange(len(models))
    w = 0.35
    fig, ax = plt.subplots(figsize=(8.5, 5))
    b1 = ax.bar(x - w / 2, in_means, w, label="Mean In-Domain Accuracy", color="#5965df")
    b2 = ax.bar(x + w / 2, cross_means, w, label="Mean Cross-Domain Accuracy", color="#8b5cf6")

    for bars in (b1, b2):
        for bar in bars:
            h = bar.get_height()
            ax.annotate(f"{h*100:.2f}%", xy=(bar.get_x() + bar.get_width() / 2, h),
                        xytext=(0, 4), textcoords="offset points", ha="center", fontsize=9, fontweight="bold")

    ax.set_xticks(x)
    ax.set_xticklabels(models)
    ax.set_ylim(0.55, 0.84)
    ax.set_ylabel("Mean Accuracy")
    ax.set_title("Domain Generalization: In-Domain vs. Unseen Cross-Domain Accuracy")
    ax.legend()
    plt.tight_layout()
    fig.savefig(RES_FIG_DIR / "07_domain_generalization_comparison.png", dpi=200)
    plt.close(fig)


def draw_box(ax, x, y, w, h, title, subtitle, color="#eef0ff", edge="#5965df"):
    rect = patches.FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.02,rounding_size=0.03",
                                  facecolor=color, edgecolor=edge, linewidth=1.6)
    ax.add_patch(rect)
    ax.text(x + w / 2, y + h * 0.62, title, ha="center", va="center", fontsize=9.5, fontweight="bold", color="#172033")
    ax.text(x + w / 2, y + h * 0.30, subtitle, ha="center", va="center", fontsize=8, color="#475467")


def generate_architecture_diagrams() -> None:
    # System Architecture Diagram
    fig, ax = plt.subplots(figsize=(12, 7))
    ax.set_xlim(0, 1)
    ax.set_ylim(0, 1)
    ax.axis("off")
    ax.set_title("Ecommerce Consumer Intelligence — System Architecture", fontsize=14, fontweight="bold", pad=12)

    draw_box(ax, 0.05, 0.72, 0.25, 0.16, "React + TypeScript UI", "Vite + Tailwind (Port 5173)\nLivePredict, Models, ABSA", "#eef0ff", "#5965df")
    draw_box(ax, 0.05, 0.44, 0.25, 0.16, "Streamlit Dashboard", "app/app.py\nRFM, Churn, Cohorts, ABSA", "#ecfdf3", "#10a879")
    draw_box(ax, 0.38, 0.56, 0.24, 0.20, "FastAPI Backend (api.py)", "REST API + JWT Auth (Port 8000)\n/api/predict/live & /enhanced", "#f5f3ff", "#8b5cf6")

    draw_box(ax, 0.70, 0.76, 0.25, 0.14, "DistilBERT Transformer", "models/sentiment_model/\nFine-tuned 3-class classifier", "#ecfdf3", "#10a879")
    draw_box(ax, 0.70, 0.57, 0.25, 0.14, "TF-IDF + LR & Linear SVM", "logistic_regression_home.joblib\nsvm_home.joblib + tfidf_home", "#fffbeb", "#f3a712")
    draw_box(ax, 0.70, 0.38, 0.25, 0.14, "Hybrid ABSA Engine", "src/aspect_extraction.py\n6 Aspects + Clause DistilBERT", "#fef3f2", "#e45b70")

    draw_box(ax, 0.22, 0.10, 0.56, 0.16, "Data & Research Evaluation Layer",
             "45,000 Balanced Reviews (Home & Kitchen, Appliances, Sports & Outdoors)\n"
             "Cross-Domain, Ablation, Bootstrap CI & McNemar, Error Analysis, ABSA Benchmark", "#f1f3f9", "#475467")

    arrow_kw = dict(arrowstyle="->", lw=1.6, color="#475467")
    ax.annotate("", xy=(0.38, 0.68), xytext=(0.30, 0.80), arrowprops=arrow_kw)
    ax.annotate("", xy=(0.38, 0.62), xytext=(0.30, 0.52), arrowprops=arrow_kw)
    ax.annotate("", xy=(0.70, 0.83), xytext=(0.62, 0.70), arrowprops=arrow_kw)
    ax.annotate("", xy=(0.70, 0.64), xytext=(0.62, 0.66), arrowprops=arrow_kw)
    ax.annotate("", xy=(0.70, 0.45), xytext=(0.62, 0.60), arrowprops=arrow_kw)
    ax.annotate("", xy=(0.50, 0.26), xytext=(0.50, 0.56), arrowprops=arrow_kw)

    plt.tight_layout()
    fig.savefig(ARCH_FIG_DIR / "system_architecture.png", dpi=200)
    plt.close(fig)

    # Data Flow Diagram
    fig, ax = plt.subplots(figsize=(12, 4.8))
    ax.set_xlim(0, 1)
    ax.set_ylim(0, 1)
    ax.axis("off")
    ax.set_title("Ecommerce Consumer Intelligence — End-to-End Data Flow", fontsize=14, fontweight="bold", pad=12)

    stages = [
        (0.03, "1. Raw & Processed\nDatasets", "45K Reviews\n3 Balanced Domains"),
        (0.22, "2. Preprocessing &\nStratified Split", "seed=42, 80/20\nTrain-only TF-IDF"),
        (0.41, "3. Model Training &\nInference", "LR, Linear SVM\nDistilBERT"),
        (0.60, "4. Hybrid ABSA &\nAnalytics", "Clause Split + Regex\n+ DistilBERT"),
        (0.79, "5. API & Dual UI\nServing", "FastAPI JSON\nReact + Streamlit"),
    ]
    for idx, (x0, t, sub) in enumerate(stages):
        draw_box(ax, x0, 0.30, 0.16, 0.42, t, sub, "#eef0ff" if idx % 2 == 0 else "#ecfdf3", "#5965df" if idx % 2 == 0 else "#10a879")
        if idx < len(stages) - 1:
            ax.annotate("", xy=(stages[idx + 1][0], 0.51), xytext=(x0 + 0.16, 0.51),
                        arrowprops=dict(arrowstyle="->", lw=2.0, color="#172033"))

    plt.tight_layout()
    fig.savefig(ARCH_FIG_DIR / "data_flow_diagram.png", dpi=200)
    plt.close(fig)


def main():
    cd_df = pd.read_csv(PROJECT_ROOT / "outputs" / "cross_domain" / "cross_domain_metrics.csv")
    fig1_model_comparison(cd_df)
    fig2_cross_domain_heatmap(cd_df)
    fig3_confusion_matrices()
    fig4_aspect_f1()
    fig5_sentiment_distribution()
    fig6_bootstrap_ci()
    fig7_domain_generalization(cd_df)
    generate_architecture_diagrams()
    print("Generated 7 research figures in outputs/research_figures/ and 2 diagrams in research/figures/.")


if __name__ == "__main__":
    main()
