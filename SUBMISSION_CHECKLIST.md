# Submission Checklist — Ecommerce Consumer Intelligence

## Core Application & Serving
- [x] FastAPI backend (`api.py`) starts cleanly on `127.0.0.1:8000` without `--reload`
- [x] Swagger UI (`/docs`) and OpenAPI schema (`/openapi.json`) verified (`200 OK`)
- [x] `/api/predict/live` and `/api/predict/enhanced` verified (`200 OK`, validation `422` on empty text)
- [x] All 3 sentiment models (`DistilBERT`, `Logistic Regression`, `Linear SVM`) + ABSA verified
- [x] React + TypeScript + Vite frontend builds cleanly (`tsc && vite build`, 0 errors)
- [x] Live Predictor page (`frontend/src/pages/LivePredict.tsx`) supports category selector, manual predict, auto-predict toggle, 3-class probability bars, phrase highlighting, 6-aspect breakdown, prediction history, and CSV export

## Research & Reproducibility
- [x] `experiment_config.json` with fixed `random_seed = 42` and stratified `80/20` splits
- [x] `EXPERIMENTS.md` tracking completed vs. pending experiments
- [x] `research/FINAL_RESULTS.md`, `research/METHODOLOGY.md`, `research/LIMITATIONS.md`, `research/REPRODUCIBILITY.md`
- [x] `PROJECT_SUMMARY.md` academic overview
- [x] `README.md` verified against actual commands, ports, and endpoints
- [x] Automated test suite (`python -m unittest discover -s tests -v`) passing
