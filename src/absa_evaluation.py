"""
ABSA Evaluation Module for EcommerceConsumerIntelligence.

Evaluates the existing hybrid ABSA pipeline (keyword-based aspect detection +
clause-level DistilBERT sentiment classification) against a manually annotated
50-review benchmark covering all 6 core e-commerce aspects:
Quality, Price, Delivery, Durability, Design, Usability.

Clearly distinguishes:
1. Keyword-based aspect detection (rule/lexicon matching) vs. genuine learned aspect extraction.
2. Aspect-level sentiment classification accuracy/F1 on matched clauses.
"""

import json
import sys
from pathlib import Path
from typing import Dict, List, Any, Tuple
import pandas as pd
from sklearn.metrics import precision_recall_fscore_support

PROJECT_ROOT = Path(__file__).resolve().parent.parent
sys.path.append(str(PROJECT_ROOT / "src"))

from aspect_extraction import AspectSentimentAnalyzer

ASPECTS = ["Quality", "Price", "Delivery", "Durability", "Design", "Usability"]

# 50 manually annotated evaluation samples across Home & Kitchen, Appliances, Sports & Outdoors
ANNOTATED_SAMPLES: List[Dict[str, Any]] = [
    {"text": "The build quality is outstanding and it cleans up in seconds!", "aspects": {"Quality": "positive", "Usability": "positive"}},
    {"text": "Great product quality, but the delivery was delayed by a week.", "aspects": {"Quality": "positive", "Delivery": "negative"}},
    {"text": "Very expensive for such cheap plastic material, broke within two days.", "aspects": {"Price": "negative", "Quality": "negative", "Durability": "negative"}},
    {"text": "Sleek modern design and very easy to assemble.", "aspects": {"Design": "positive", "Usability": "positive"}},
    {"text": "Arrived on time and well packaged, works as expected.", "aspects": {"Delivery": "positive", "Usability": "positive"}},
    {"text": "The motor stopped working after three uses. Total waste of money.", "aspects": {"Durability": "negative", "Price": "negative"}},
    {"text": "Lightweight and compact size, fits nicely on my kitchen counter.", "aspects": {"Design": "positive"}},
    {"text": "Instructions were confusing and installation took forever.", "aspects": {"Usability": "negative"}},
    {"text": "Affordable price and surprisingly sturdy craftsmanship.", "aspects": {"Price": "positive", "Quality": "positive"}},
    {"text": "The box arrived crushed and the lid was cracked.", "aspects": {"Delivery": "negative", "Durability": "negative"}},
    {"text": "Love the matte black finish, though it is a bit noisy during operation.", "aspects": {"Design": "positive", "Usability": "negative"}},
    {"text": "Overpriced compared to similar models with better performance.", "aspects": {"Price": "negative", "Usability": "negative"}},
    {"text": "Fast shipping and the stainless steel material feels premium.", "aspects": {"Delivery": "positive", "Quality": "positive"}},
    {"text": "Flimsy handle feels like it might snap, not durable at all.", "aspects": {"Quality": "negative", "Durability": "negative"}},
    {"text": "Good value for the money, does the job reliably.", "aspects": {"Price": "positive", "Usability": "positive"}},
    {"text": "Terrible packaging, the courier left it in the rain and it got damaged.", "aspects": {"Delivery": "negative"}},
    {"text": "Super easy to clean and convenient for daily smoothies.", "aspects": {"Usability": "positive"}},
    {"text": "Color looks duller in person and the unit is quite bulky.", "aspects": {"Design": "negative"}},
    {"text": "Solid construction that has lasted over two years without any wear.", "aspects": {"Quality": "positive", "Durability": "positive"}},
    {"text": "Defective unit out of the box, wouldn't turn on.", "aspects": {"Quality": "negative", "Usability": "negative"}},
    {"text": "Great bargain! Works quietly and looks stylish.", "aspects": {"Price": "positive", "Usability": "positive", "Design": "positive"}},
    {"text": "Shipping was fast, however the assembly manual was missing.", "aspects": {"Delivery": "positive", "Usability": "negative"}},
    {"text": "It looks nice on the shelf, but the plastic feels cheap.", "aspects": {"Design": "positive", "Quality": "negative"}},
    {"text": "Cracked after the first wash, very poor longevity.", "aspects": {"Durability": "negative"}},
    {"text": "Reasonable cost for a functional everyday appliance.", "aspects": {"Price": "positive", "Usability": "positive"}},
    {"text": "Delayed delivery ruined the gift, though the item itself is well made.", "aspects": {"Delivery": "negative", "Quality": "positive"}},
    {"text": "Difficult to use controls and loud motor noise.", "aspects": {"Usability": "negative"}},
    {"text": "Perfect fit for our small apartment and sturdy enough for heavy pans.", "aspects": {"Design": "positive", "Quality": "positive"}},
    {"text": "Not worth the price tag; fell apart within a month.", "aspects": {"Price": "negative", "Durability": "negative"}},
    {"text": "Packaged securely and shipped the same day.", "aspects": {"Delivery": "positive"}},
    {"text": "Ugly color and bulky footprint, takes up too much counter space.", "aspects": {"Design": "negative"}},
    {"text": "The finish scratched easily, disappointing material quality.", "aspects": {"Quality": "negative"}},
    {"text": "Easy to use right out of the box, great performance.", "aspects": {"Usability": "positive"}},
    {"text": "A bit pricey, yet the durability makes it worth every penny.", "aspects": {"Price": "negative", "Durability": "positive"}},
    {"text": "Arrived broken in shipping, had to request a replacement.", "aspects": {"Delivery": "negative", "Durability": "negative"}},
    {"text": "Compact design, easy to store, and affordable.", "aspects": {"Design": "positive", "Price": "positive"}},
    {"text": "The zipper broke on day one, total junk.", "aspects": {"Durability": "negative", "Quality": "negative"}},
    {"text": "Works fine so far, nothing extraordinary.", "aspects": {"Usability": "neutral"}},
    {"text": "Delivery took two weeks, which was frustrating.", "aspects": {"Delivery": "negative"}},
    {"text": "Premium feel, sleek aesthetics, and effortless operation.", "aspects": {"Quality": "positive", "Design": "positive", "Usability": "positive"}},
    {"text": "Too heavy to carry around on hikes, though the material is durable.", "aspects": {"Design": "negative", "Durability": "positive"}},
    {"text": "Great deal during the sale, very happy with the value.", "aspects": {"Price": "positive"}},
    {"text": "Stopped working mid-cycle and smelled like it might burn out.", "aspects": {"Durability": "negative"}},
    {"text": "Simple installation and clear settings.", "aspects": {"Usability": "positive"}},
    {"text": "Poorly made seams that started to tear after one week.", "aspects": {"Quality": "negative", "Durability": "negative"}},
    {"text": "Arrived two days early and in mint condition.", "aspects": {"Delivery": "positive"}},
    {"text": "Overpriced for basic functionality.", "aspects": {"Price": "negative", "Usability": "neutral"}},
    {"text": "Sturdy frame, modern look, and priced fairly.", "aspects": {"Quality": "positive", "Design": "positive", "Price": "positive"}},
    {"text": "Noisy fan and cheap buttons.", "aspects": {"Usability": "negative", "Quality": "negative"}},
    {"text": "I bought this as a gift for my sister.", "aspects": {}},
]


def evaluate_absa(analyzer: AspectSentimentAnalyzer, samples: List[Dict[str, Any]]) -> Dict[str, Any]:
    """
    Evaluates aspect detection (P/R/F1 per aspect and macro/micro) and
    aspect-level sentiment classification on matched aspects.
    """
    per_aspect_counts: Dict[str, Dict[str, int]] = {
        asp: {"tp": 0, "fp": 0, "fn": 0} for asp in ASPECTS
    }
    sent_y_true: List[str] = []
    sent_y_pred: List[str] = []
    per_aspect_sent: Dict[str, Tuple[List[str], List[str]]] = {asp: ([], []) for asp in ASPECTS}

    for sample in samples:
        gold_aspects: Dict[str, str] = sample["aspects"]
        pred_raw = analyzer.analyze_review(sample["text"]).get("aspects", {})
        pred_aspects = {k: v["sentiment"] for k, v in pred_raw.items()}

        for asp in ASPECTS:
            in_gold = asp in gold_aspects
            in_pred = asp in pred_aspects
            if in_gold and in_pred:
                per_aspect_counts[asp]["tp"] += 1
                sent_y_true.append(gold_aspects[asp])
                sent_y_pred.append(pred_aspects[asp])
                per_aspect_sent[asp][0].append(gold_aspects[asp])
                per_aspect_sent[asp][1].append(pred_aspects[asp])
            elif in_pred and not in_gold:
                per_aspect_counts[asp]["fp"] += 1
            elif in_gold and not in_pred:
                per_aspect_counts[asp]["fn"] += 1

    aspect_rows = []
    total_tp = total_fp = total_fn = 0
    for asp in ASPECTS:
        tp = per_aspect_counts[asp]["tp"]
        fp = per_aspect_counts[asp]["fp"]
        fn = per_aspect_counts[asp]["fn"]
        total_tp += tp
        total_fp += fp
        total_fn += fn

        prec = tp / (tp + fp) if (tp + fp) > 0 else 0.0
        rec = tp / (tp + fn) if (tp + fn) > 0 else 0.0
        f1 = (2 * prec * rec / (prec + rec)) if (prec + rec) > 0 else 0.0

        y_t, y_p = per_aspect_sent[asp]
        sent_acc = sum(1 for a, b in zip(y_t, y_p) if a == b) / len(y_t) if y_t else 0.0

        aspect_rows.append({
            "aspect": asp,
            "tp": tp,
            "fp": fp,
            "fn": fn,
            "detection_precision": round(prec, 4),
            "detection_recall": round(rec, 4),
            "detection_f1": round(f1, 4),
            "sentiment_accuracy_on_matched": round(sent_acc, 4),
            "matched_support": len(y_t),
        })

    micro_p = total_tp / (total_tp + total_fp) if (total_tp + total_fp) > 0 else 0.0
    micro_r = total_tp / (total_tp + total_fn) if (total_tp + total_fn) > 0 else 0.0
    micro_f1 = (2 * micro_p * micro_r / (micro_p + micro_r)) if (micro_p + micro_r) > 0 else 0.0
    macro_f1_det = sum(r["detection_f1"] for r in aspect_rows) / len(aspect_rows)

    sent_p, sent_r, sent_f1, _ = precision_recall_fscore_support(
        sent_y_true, sent_y_pred, average="macro", zero_division=0
    )
    sent_acc_overall = (
        sum(1 for a, b in zip(sent_y_true, sent_y_pred) if a == b) / len(sent_y_true)
        if sent_y_true
        else 0.0
    )

    return {
        "num_samples": len(samples),
        "methodology_note": (
            "Aspect detection uses deterministic regex/keyword lexicon matching (6 aspects); "
            "aspect sentiment uses clause-level DistilBERT inference. This is a hybrid "
            "lexicon-detection + transformer-sentiment pipeline, not an end-to-end neural ABSA model."
        ),
        "detection_micro": {
            "precision": round(micro_p, 4),
            "recall": round(micro_r, 4),
            "f1": round(micro_f1, 4),
        },
        "detection_macro_f1": round(macro_f1_det, 4),
        "sentiment_on_detected_aspects": {
            "accuracy": round(sent_acc_overall, 4),
            "macro_precision": round(float(sent_p), 4),
            "macro_recall": round(float(sent_r), 4),
            "macro_f1": round(float(sent_f1), 4),
            "evaluated_pairs": len(sent_y_true),
        },
        "per_aspect": aspect_rows,
    }


def main():
    output_dir = PROJECT_ROOT / "outputs" / "absa_evaluation"
    output_dir.mkdir(parents=True, exist_ok=True)

    analyzer = AspectSentimentAnalyzer()
    results = evaluate_absa(analyzer, ANNOTATED_SAMPLES)

    metrics_path = output_dir / "absa_eval_metrics.json"
    with open(metrics_path, "w", encoding="utf-8") as f:
        json.dump(results, f, indent=2)

    df_report = pd.DataFrame(results["per_aspect"])
    csv_path = output_dir / "absa_per_aspect_report.csv"
    df_report.to_csv(csv_path, index=False)

    print("=" * 65)
    print("ABSA BENCHMARK EVALUATION (50 Manually Annotated Reviews)")
    print("=" * 65)
    print(f"Aspect Detection (Micro) -> P: {results['detection_micro']['precision']:.4f} | "
          f"R: {results['detection_micro']['recall']:.4f} | F1: {results['detection_micro']['f1']:.4f}")
    print(f"Aspect Detection (Macro F1): {results['detection_macro_f1']:.4f}")
    print(f"Aspect Sentiment (Matched) -> Acc: {results['sentiment_on_detected_aspects']['accuracy']:.4f} | "
          f"Macro F1: {results['sentiment_on_detected_aspects']['macro_f1']:.4f} "
          f"(n={results['sentiment_on_detected_aspects']['evaluated_pairs']})")
    print("\nPer-Aspect Breakdown:")
    print(df_report.to_string(index=False))
    print(f"\nSaved metrics to: {metrics_path}")
    print(f"Saved table to:   {csv_path}")


if __name__ == "__main__":
    main()
