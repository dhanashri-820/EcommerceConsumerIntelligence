# 05 — Dataset Description

## Source & Domains
The project uses balanced e-commerce product review datasets derived from Amazon Reviews (`data/processed/`):

| Domain | File Path | Total Rows | Classes | Split Strategy |
|---|---|---:|---|---|
| Home & Kitchen | `data/processed/home_kitchen_balanced.csv` | 15,000 | Negative, Neutral, Positive | 80/20 Stratified (`seed=42`) |
| Appliances | `data/processed/appliances_balanced.csv` | 15,000 | Negative, Neutral, Positive | 80/20 Stratified (`seed=42`) |
| Sports & Outdoors | `data/processed/sports_outdoors_balanced.csv` | 15,000 | Negative, Neutral, Positive | 80/20 Stratified (`seed=42`) |

**Total Dataset Size:** 45,000 balanced reviews across 3 distinct product categories.

## Schema
Each processed CSV contains:
- `rating`: Original star rating
- `text`: Raw customer review text
- `sentiment`: Ground-truth 3-class label (`negative`, `neutral`, `positive`)

## ABSA Evaluation Benchmark
Because the 45K Amazon review corpus does not include ground-truth aspect-level annotations, `src/absa_evaluation.py` introduces a manually annotated 50-review benchmark covering all 6 target aspects (`Quality`, `Price`, `Delivery`, `Durability`, `Design`, `Usability`) plus negative/no-aspect controls.
