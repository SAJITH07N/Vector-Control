"""Module 3 — Embedding Diagnostics endpoint."""

from typing import List, Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from data.sample_dataset import SAMPLE_QUERIES
from services.diagnostic_service import (
    category_similarity_matrix,
    detect_outliers,
    detect_overlap,
    retrieval_failures,
)
from services.embedding_service import embed_texts
from store import DATASETS

router = APIRouter()


class AnalyzeRequest(BaseModel):
    dataset_id: str
    queries: Optional[List[dict]] = None


@router.post("/analyze")
def analyze(req: AnalyzeRequest):
    ds = DATASETS.get(req.dataset_id)
    if not ds or ds["embeddings"] is None:
        raise HTTPException(404, "Dataset not found or embeddings not generated yet")

    queries = req.queries or SAMPLE_QUERIES
    q_embs = embed_texts([q["query"] for q in queries])

    return {
        "category_similarity": category_similarity_matrix(ds["embeddings"], ds["categories"]),
        "overlap_pairs": detect_overlap(ds["embeddings"], ds["categories"], ds["documents"]),
        "outliers": detect_outliers(ds["embeddings"], ds["categories"], ds["documents"]),
        "retrieval_failures": retrieval_failures(
            q_embs, queries, ds["embeddings"], ds["categories"], ds["documents"]
        ),
    }
