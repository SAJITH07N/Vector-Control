"""Module 1 — Data & Model Connector endpoints."""

import csv
import io
import json as json_lib
from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from data.sample_dataset import SAMPLE_DOCUMENTS
from services.embedding_service import embed_texts, MODEL_NAME
from store import DATASETS, new_id

router = APIRouter()


class UploadRequest(BaseModel):
    name: str
    content: str
    format: str  # "csv" | "json" | "txt"


def _parse(content: str, fmt: str) -> list[dict]:
    docs = []
    if fmt == "csv":
        reader = csv.DictReader(io.StringIO(content))
        for row in reader:
            text = row.get("Text") or row.get("text", "")
            category = row.get("Category") or row.get("category", "uncategorized")
            docs.append({"text": text, "category": category})
    elif fmt == "json":
        data = json_lib.loads(content)
        for row in data:
            docs.append({"text": row.get("text", ""), "category": row.get("category", "uncategorized")})
    else:  # txt — one record per line
        for line in content.splitlines():
            if line.strip():
                docs.append({"text": line.strip(), "category": "uncategorized"})
    return [d for d in docs if d["text"]]


@router.post("/upload")
def upload_dataset(req: UploadRequest):
    docs = _parse(req.content, req.format)
    if not docs:
        raise HTTPException(400, "No documents could be parsed from the upload.")
    dataset_id = new_id("ds")
    DATASETS[dataset_id] = {
        "id": dataset_id,
        "name": req.name,
        "documents": [d["text"] for d in docs],
        "categories": [d["category"] for d in docs],
        "embeddings": None,
        "model": None,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    return {"dataset_id": dataset_id, "num_documents": len(docs)}


@router.post("/load-sample")
def load_sample():
    """Loads the bundled Customer Support Knowledge Base and embeds it
    immediately, so the whole platform is usable with one click."""
    dataset_id = new_id("ds")
    texts = [d["text"] for d in SAMPLE_DOCUMENTS]
    categories = [d["category"] for d in SAMPLE_DOCUMENTS]
    embeddings = embed_texts(texts)
    DATASETS[dataset_id] = {
        "id": dataset_id,
        "name": "Customer Support Knowledge Base (sample)",
        "documents": texts,
        "categories": categories,
        "embeddings": embeddings,
        "model": MODEL_NAME,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    return {
        "dataset_id": dataset_id,
        "num_documents": len(texts),
        "embedding_dim": int(embeddings.shape[1]),
        "model": MODEL_NAME,
    }


@router.get("")
def list_datasets():
    return [
        {
            "id": d["id"], "name": d["name"], "num_documents": len(d["documents"]),
            "has_embeddings": d["embeddings"] is not None,
            "categories": sorted(set(d["categories"])),
            "created_at": d.get("created_at"),
        }
        for d in DATASETS.values()
    ]


@router.get("/{dataset_id}")
def get_dataset(dataset_id: str):
    d = DATASETS.get(dataset_id)
    if not d:
        raise HTTPException(404, "Dataset not found")
    return {
        "id": d["id"], "name": d["name"], "num_documents": len(d["documents"]),
        "has_embeddings": d["embeddings"] is not None,
        "categories": sorted(set(d["categories"])),
        "model": d.get("model"),
        "created_at": d.get("created_at"),
        "embedding_dim": int(d["embeddings"].shape[1]) if d["embeddings"] is not None else None,
    }


@router.delete("/{dataset_id}")
def delete_dataset(dataset_id: str):
    if dataset_id not in DATASETS:
        raise HTTPException(404, "Dataset not found")
    del DATASETS[dataset_id]
    # Steering directions are dataset-agnostic (built from standalone example
    # text), so they're left alone. Experiments that reference this dataset
    # become orphaned records — kept for history rather than silently deleted.
    return {"deleted": dataset_id}
