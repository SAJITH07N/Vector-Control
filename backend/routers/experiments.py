"""Module 5 — Experiment & Evaluation Engine (+ the export half of Module 6).

This is the module the spec calls "critical for judging": without it you can
only show that vectors changed, not that the change helped. Every run
computes baseline vs. steered metrics on the SAME fixed queries, plus:
  - a per-category breakdown (spec Experiment 3: semantic preservation)
  - a neighbourhood-preservation score (spec 8.3's "Neighbourhood
    preservation" metric: how much each query's actual top-k neighbour SET
    changes after steering, not just the ranking metrics)
  - a timestamp, so /export produces a genuinely reproducible record
    (spec Module 6)

/sweep implements spec Experiment 1 (controllability): run one alpha at a
time and you only see one point. Run a sweep and you see whether strength
produces a *predictable* change — the actual controllability claim.
"""

import csv
import io
import json
from datetime import datetime, timezone
from typing import List, Optional

import numpy as np
from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import Response

from data.sample_dataset import SAMPLE_QUERIES
from pydantic import BaseModel
from services.embedding_service import embed_texts
from services.evaluation_service import ndcg_at_k, precision_at_k, recall_at_k, reciprocal_rank
from services.similarity_service import nearest_neighbors
from services.steering_service import apply_steering
from store import DATASETS, DIRECTIONS, EXPERIMENTS, new_id

router = APIRouter()


class RunRequest(BaseModel):
    dataset_id: str
    direction_id: str
    alpha: float = 1.0
    k: int = 5
    queries: Optional[List[dict]] = None


class SweepRequest(BaseModel):
    dataset_id: str
    direction_id: str
    alphas: List[float] = [-2.0, -1.0, -0.5, 0.0, 0.5, 1.0, 1.5, 2.0]
    k: int = 5
    queries: Optional[List[dict]] = None


def _evaluate(query_embs: np.ndarray, queries: list[dict], ds: dict, k: int, baseline_neighbor_sets=None):
    recalls, precisions, rrs, ndcgs, neighbor_overlaps = [], [], [], [], []
    per_category: dict[str, list[float]] = {}
    neighbor_sets = []

    for i, (q_emb, q) in enumerate(zip(query_embs, queries)):
        idx, _ = nearest_neighbors(q_emb, ds["embeddings"], k=k)
        idx_set = set(int(j) for j in idx)
        neighbor_sets.append(idx_set)

        flags = [1 if ds["categories"][j] == q["expected_category"] else 0 for j in idx]
        total_relevant = sum(1 for c in ds["categories"] if c == q["expected_category"])

        recalls.append(recall_at_k(flags, total_relevant, k))
        precisions.append(precision_at_k(flags, k))
        rrs.append(reciprocal_rank(flags))
        ndcgs.append(ndcg_at_k(flags, k))
        per_category.setdefault(q["expected_category"], []).append(ndcgs[-1])

        if baseline_neighbor_sets is not None:
            base_set = baseline_neighbor_sets[i]
            overlap = len(idx_set & base_set) / k if k else 0.0
            neighbor_overlaps.append(overlap)

    metrics = {
        "recall@k": float(np.mean(recalls)) if recalls else 0.0,
        "precision@k": float(np.mean(precisions)) if precisions else 0.0,
        "mrr": float(np.mean(rrs)) if rrs else 0.0,
        "ndcg@k": float(np.mean(ndcgs)) if ndcgs else 0.0,
    }
    if baseline_neighbor_sets is not None:
        metrics["neighbourhood_preservation"] = float(np.mean(neighbor_overlaps)) if neighbor_overlaps else 0.0

    category_scores = {c: float(np.mean(v)) for c, v in per_category.items()}
    return metrics, category_scores, neighbor_sets


@router.post("/run")
def run_experiment(req: RunRequest):
    ds = DATASETS.get(req.dataset_id)
    direction_entry = DIRECTIONS.get(req.direction_id)
    if not ds or ds["embeddings"] is None:
        raise HTTPException(404, "Dataset not found or embeddings not generated yet")
    if not direction_entry:
        raise HTTPException(404, "Steering direction not found")

    queries = req.queries or SAMPLE_QUERIES
    q_embs = embed_texts([q["query"] for q in queries])

    baseline_metrics, baseline_by_cat, baseline_neighbor_sets = _evaluate(q_embs, queries, ds, req.k)

    direction = direction_entry["vector"]
    steered_embs = np.array([apply_steering(e, direction, req.alpha) for e in q_embs])
    steered_metrics, steered_by_cat, _ = _evaluate(
        steered_embs, queries, ds, req.k, baseline_neighbor_sets=baseline_neighbor_sets
    )

    preservation = []
    for cat in sorted(set(q["expected_category"] for q in queries)):
        b = baseline_by_cat.get(cat, 0.0)
        s = steered_by_cat.get(cat, 0.0)
        preservation.append({
            "category": cat, "baseline_score": b, "steered_score": s,
            "regressed": s < b - 0.05,
        })

    cosine_preservation = float(np.mean([
        float(np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b) + 1e-9))
        for a, b in zip(q_embs, steered_embs)
    ])) if len(q_embs) else 0.0

    experiment_id = new_id("exp")
    record = {
        "id": experiment_id,
        "dataset_id": req.dataset_id,
        "direction_id": req.direction_id,
        "alpha": req.alpha,
        "k": req.k,
        "queries": queries,
        "baseline_metrics": baseline_metrics,
        "steered_metrics": steered_metrics,
        "preservation": preservation,
        "cosine_preservation": cosine_preservation,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    EXPERIMENTS[experiment_id] = record
    return record


@router.post("/sweep")
def sweep_experiment(req: SweepRequest):
    """Experiment 1 (controllability): run every alpha against the SAME
    queries and report, per alpha, the retrieval metrics, the embedding
    preservation, and the alignment with the steering direction itself
    (mean cosine between the steered query embedding and the unit direction
    vector — this is what 'does strength produce a predictable change'
    actually means, made measurable)."""
    ds = DATASETS.get(req.dataset_id)
    direction_entry = DIRECTIONS.get(req.direction_id)
    if not ds or ds["embeddings"] is None:
        raise HTTPException(404, "Dataset not found or embeddings not generated yet")
    if not direction_entry:
        raise HTTPException(404, "Steering direction not found")

    queries = req.queries or SAMPLE_QUERIES
    q_embs = embed_texts([q["query"] for q in queries])
    direction = direction_entry["vector"]

    _, _, baseline_neighbor_sets = _evaluate(q_embs, queries, ds, req.k)

    points = []
    for alpha in req.alphas:
        steered_embs = np.array([apply_steering(e, direction, alpha) for e in q_embs])
        metrics, _, _ = _evaluate(steered_embs, queries, ds, req.k, baseline_neighbor_sets=baseline_neighbor_sets)

        alignment = float(np.mean([float(np.dot(e, direction)) for e in steered_embs]))
        cosine_preservation = float(np.mean([
            float(np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b) + 1e-9))
            for a, b in zip(q_embs, steered_embs)
        ])) if len(q_embs) else 0.0

        points.append({
            "alpha": alpha,
            "ndcg@k": metrics["ndcg@k"],
            "recall@k": metrics["recall@k"],
            "alignment_with_direction": alignment,
            "cosine_preservation": cosine_preservation,
            "neighbourhood_preservation": metrics["neighbourhood_preservation"],
        })

    return {"dataset_id": req.dataset_id, "direction_id": req.direction_id, "k": req.k, "points": points}


@router.get("/{experiment_id}")
def get_experiment(experiment_id: str):
    record = EXPERIMENTS.get(experiment_id)
    if not record:
        raise HTTPException(404, "Experiment not found")
    return record


@router.get("")
def list_experiments():
    return sorted(EXPERIMENTS.values(), key=lambda r: r.get("created_at", ""), reverse=True)


@router.get("/{experiment_id}/export")
def export_experiment(experiment_id: str, format: str = Query("json", pattern="^(json|csv)$")):
    """Module 6: reproducible experiment report, as JSON or CSV."""
    record = EXPERIMENTS.get(experiment_id)
    if not record:
        raise HTTPException(404, "Experiment not found")

    if format == "json":
        body = json.dumps(record, indent=2)
        return Response(
            content=body, media_type="application/json",
            headers={"Content-Disposition": f'attachment; filename="{experiment_id}.json"'},
        )

    # CSV: one row per metric, baseline vs steered side by side
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(["experiment_id", record["id"]])
    writer.writerow(["dataset_id", record["dataset_id"]])
    writer.writerow(["direction_id", record["direction_id"]])
    writer.writerow(["alpha", record["alpha"]])
    writer.writerow(["created_at", record.get("created_at", "")])
    writer.writerow([])
    writer.writerow(["metric", "baseline", "steered"])
    for key in record["baseline_metrics"]:
        writer.writerow([key, record["baseline_metrics"][key], record["steered_metrics"].get(key, "")])
    writer.writerow([])
    writer.writerow(["category", "baseline_score", "steered_score", "regressed"])
    for p in record["preservation"]:
        writer.writerow([p["category"], p["baseline_score"], p["steered_score"], p["regressed"]])

    return Response(
        content=buf.getvalue(), media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="{experiment_id}.csv"'},
    )
