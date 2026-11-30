# Academic Demonstration Guide — Ecommerce Consumer Intelligence

1. **Project Introduction:** Present the platform as a full-stack e-commerce review intelligence system combining classical ML, fine-tuned DistilBERT, hybrid ABSA, and customer analytics.
2. **Problem Statement:** Star ratings hide *why* customers are dissatisfied; Bag-of-Words models struggle with mixed-sentiment clauses ("great quality, terrible shipping") and domain shift across product categories.
3. **Objectives:** Benchmark LR, SVM, and DistilBERT; quantify cross-domain generalization; evaluate clause-level ABSA across 6 product dimensions; validate findings statistically; deploy via FastAPI + React + Streamlit.
4. **System Architecture:** Show [`research/figures/system_architecture.png`](research/figures/system_architecture.png) and [`research/figures/data_flow_diagram.png`](research/figures/data_flow_diagram.png).
5. **Dataset Explanation:** 45,000 balanced reviews (15,000 per domain, 5,000 per sentiment class) across Home & Kitchen, Appliances, and Sports & Outdoors.
6. **ML Model Explanation:** Explain TF-IDF (`ngram_range=(1,2)`, `max_features=50000`) + LR/SVM vs. fine-tuned `distilbert-base-uncased`.
7. **Live Sentiment Prediction Demo:**
   - Start backend: `.\.venv\Scripts\python.exe -m uvicorn api:app --host 127.0.0.1 --port 8000`
   - Start frontend: `cd frontend; npm run dev`
   - Open `http://localhost:5173/live-predict`, enter a mixed review (e.g., *"The stainless steel build quality is amazing, but the lid cracked within a week and delivery was delayed."*), and show all 3 model predictions, probability bars, `confidence_type`, and warnings.
8. **ABSA Demonstration:** Point out the highlighted keywords in the review text and the 6-aspect breakdown (`Quality: Positive`, `Durability: Negative`, `Delivery: Negative`, others `Not Mentioned`), then export the prediction history to CSV.
9. **Research Findings:** Walk through `outputs/research_figures/` (DistilBERT `76.50%` vs LR `72.87%`, $p = 0.000010$, cross-domain heatmap, and ABSA `0.9167` micro F1).
10. **Conclusion & Future Scope:** Summarize key contributions and discuss domain-specific weights, learned span-based ABSA, and probability calibration as next steps.
