"""Module 1 (generate) + Module 2 (visualize) + search, which doubles as the
"apply steering to a query" entrypoint used by the Vector Studio."""

from typing import Optional

import numpy as np
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel

from services.diagnostic_service import detect_outliers
from services.embedding_service import embed_texts, MODEL_NAME
from services.similarity_service import nearest_neighbors
from services.steering_service import apply_steering
from services.visualization_service import project_with_variance
from store import DATASETS, DIRECTIONS

router = APIRouter()


class GenerateRequest(BaseModel):
    dataset_id: str


@router.post("/generate")
def generate(req: GenerateRequest):
    ds = DATASETS.get(req.dataset_id)
    if not ds:
        raise HTTPException(404, "Dataset not found")
    ds["embeddings"] = embed_texts(ds["documents"])
    ds["model"] = MODEL_NAME
    return {"num_documents": len(ds["documents"]), "embedding_dim": int(ds["embeddings"].shape[1])}


class SearchRequest(BaseModel):
    dataset_id: str
    query: str
    k: int = 6
    direction_id: Optional[str] = None
    alpha: float = 0.0


@router.post("/search")
def search(req: SearchRequest):
    ds = DATASETS.get(req.dataset_id)
    if not ds or ds["embeddings"] is None:
        raise HTTPException(404, "Dataset not found or embeddings not generated yet")

    q_emb = embed_texts([req.query])[0]

    if req.direction_id and req.alpha != 0.0:
        direction_entry = DIRECTIONS.get(req.direction_id)
        if not direction_entry:
            raise HTTPException(404, "Steering direction not found")
        q_emb = apply_steering(q_emb, direction_entry["vector"], req.alpha)

    idx, sims = nearest_neighbors(q_emb, ds["embeddings"], k=req.k)
    results = [
        {"id": int(i), "text": ds["documents"][i], "category": ds["categories"][i], "score": float(s)}
        for i, s in zip(idx, sims)
    ]
    return {"results": results}


@router.get("/visualize")
def visualize(dataset_id: str = Query(...), dims: int = Query(2, ge=2, le=3)):
    """2D or 3D scatter data (spec 5.3: '2D scatter plot' + '3D scatter plot'),
    with each point flagged as an outlier or not so the Explorer can highlight
    isolated/unusual records on the map itself, not just list them in
    Diagnostics (spec 5.3: 'Outlier highlighting')."""
    ds = DATASETS.get(dataset_id)
    if not ds or ds["embeddings"] is None:
        raise HTTPException(404, "Dataset not found or embeddings not generated yet")

    coords, variance_ratio = project_with_variance(ds["embeddings"], n_components=dims)
    outlier_ids = {o["id"] for o in detect_outliers(ds["embeddings"], ds["categories"], ds["documents"])}

    points = []
    for i in range(len(ds["documents"])):
        point = {
            "id": i, "x": float(coords[i, 0]), "y": float(coords[i, 1]),
            "text": ds["documents"][i], "category": ds["categories"][i],
            "is_outlier": i in outlier_ids,
        }
        if dims == 3:
            point["z"] = float(coords[i, 2])
        points.append(point)
    return {
        "points": points,
        "dims": dims,
        # % of the full embedding space's variance each plotted PCA axis
        # captures, e.g. [0.34, 0.21] — lets the frontend label axes honestly
        # instead of showing an unexplained "PC 1" / "PC 2".
        "explained_variance": [round(float(v), 4) for v in variance_ratio],
    }
