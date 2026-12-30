# VECTOR//CONTROL
### Embedding Intelligence & Control Platform
*Inspect. Diagnose. Steer. Evaluate.*

A developer platform for debugging why an embedding-based search or RAG
system retrieves the wrong thing, and for testing — with real measured
metrics, not just a nice-looking chart — whether a steering intervention
actually helps.

This repo ships with a built-in demo dataset (the Customer Support Knowledge
Base from the product spec) so the **entire workflow runs end-to-end with
zero setup** beyond installing dependencies. Point it at your own data later
via `/api/datasets/upload`.

## 1. Run the backend

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

First request that touches embeddings will download `all-MiniLM-L6-v2`
(~80MB) via `sentence-transformers` — needs internet the first time only.

Check it's alive: open http://localhost:8000 → `{"status": "ok", ...}`

## 2. Run the frontend

```powershell
cd frontend
npm install
npm run dev
```

Open http://localhost:5173

## 3. The workflow, in order

1. **Overview** — status summary of whatever dataset is active (or a link to Datasets if none is loaded yet).
2. **Datasets** — load the bundled sample (32 support tickets, 6 categories) or upload your own `.csv`/`.json`/`.txt`; switch between or delete previously loaded datasets.
3. **Semantic Explorer** — 2D or 3D PCA scatter; search box to locate a record by text; outliers highlighted directly on the plot; click any point for its text, category, and true nearest neighbours.
4. **Diagnostics** — editable benchmark queries (add/remove/retarget), then run: retrieval failures, cross-category overlap, category-similarity matrix, outliers — each with the underlying evidence.
5. **Vector Studio** — the "urgency" direction is pre-filled from the spec's own example. Generate it, Compare baseline vs. steered search for a query, and export the direction as a standalone `.py` file (NumPy array + `apply_steering` function, ready to paste into your own app).
6. **Experiments** — run one alpha, or run a *sweep* across many alphas to see the controllability curve (alignment with direction, nDCG@k, cosine preservation, neighbourhood preservation, all vs. alpha). Every run is saved to history with JSON/CSV export.

## Architecture

```
backend/
├── main.py                  FastAPI app, CORS, router registration
├── store.py                 in-memory dataset/direction/experiment store
├── data/sample_dataset.py   bundled demo corpus + fixed benchmark queries
├── services/
│   ├── embedding_service.py     MiniLM wrapper
│   ├── similarity_service.py    cosine similarity + kNN
│   ├── visualization_service.py PCA projection (2D or 3D)
│   ├── diagnostic_service.py    overlap / outliers / retrieval-failure analysis
│   ├── steering_service.py      contrastive direction + apply steering
│   └── evaluation_service.py    Recall@k, Precision@k, MRR, nDCG@k
└── routers/
    ├── datasets.py     upload / load-sample / list / get / delete
    ├── embeddings.py   generate / search / visualize (2D or 3D, with outlier flags)
    ├── diagnostics.py  analyze (accepts custom queries)
    ├── steering.py     create / list / export (.py snippet with the vector baked in)
    └── experiments.py  run / sweep (controllability) / list (history) / export (json or csv)

frontend/
└── src/
    ├── App.jsx, api.js
    ├── components/Sidebar.jsx, BenchmarkQueries.jsx
    └── pages/
        ├── Overview.jsx, Datasets.jsx, Explorer.jsx, Diagnostics.jsx
        ├── VectorStudio.jsx, Experiments.jsx
```

## What's deliberately NOT built (per the spec's own cut list)

Uploading *precomputed* embeddings (only raw text upload is supported),
PDF report export (JSON/CSV only), SQLite persistence (in-memory — resets
on backend restart), NLAgent integration, auth, cloud deployment, a
production vector database, and automated steering optimization are all
"nice to have" / "defer" items in the original plan or follow-on work —
skipped to protect the must-haves, all of which are now working end-to-end
including export and the controllability sweep.

`combine_directions()` already exists in `steering_service.py` for
multi-direction steering later — it's just not wired into a router yet.

## Demo script (adapt timing to what you have left)

1. **Problem (30s)** — "Embedding-based search retrieves semantically similar
   but contextually wrong results. Developers can't easily see why."
2. **Load data (15s)** — Datasets → load sample (or upload your own file live) → point at the doc/dim counts.
3. **Show the problem (45s)** — Diagnostics tab is already running; point at
   a flagged retrieval failure and the overlap pair causing it.
4. **Steer (60s)** — Vector Studio: generate the pre-filled "urgency"
   direction, run Compare at alpha=0 vs alpha=1.5, point at the NEW badges.
5. **Evaluate (60s)** — Experiments: run it, show the baseline-vs-steered bar
   chart and the per-category regression check (say it out loud if nothing
   regressed — or honestly if something did).
6. **Close (15s)** — "This is a general tool: swap in your own dataset and
   benchmark queries, and it debugs your retrieval the same way."
