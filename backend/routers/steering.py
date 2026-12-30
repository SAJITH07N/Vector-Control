"""Module 4 — Vector Steering Studio: direction creation + export.

Export (spec Module 6, bullets 1 and 4) ships the direction vector as a
literal NumPy array inside a ready-to-run Python file, together with the
exact apply_steering function from the spec (section 7.3) — a developer can
paste this straight into their own app with no dependency on this platform.
"""

from typing import List

import numpy as np
from fastapi import APIRouter, HTTPException
from fastapi.responses import Response
from pydantic import BaseModel

from services.embedding_service import embed_texts, MODEL_NAME
from services.steering_service import compute_direction
from store import DIRECTIONS, new_id

router = APIRouter()


class CreateDirectionRequest(BaseModel):
    name: str
    positive_examples: List[str]
    negative_examples: List[str]


@router.post("/create")
def create_direction(req: CreateDirectionRequest):
    if len(req.positive_examples) < 2 or len(req.negative_examples) < 2:
        raise HTTPException(400, "Use at least 2 positive and 2 negative examples.")

    pos_emb = embed_texts(req.positive_examples)
    neg_emb = embed_texts(req.negative_examples)
    direction = compute_direction(pos_emb, neg_emb)
    direction_id = new_id("dir")

    # Quick self-check: how well does the direction align with the very
    # examples used to build it? This is NOT proof of generalization — the
    # Experiments module (held-out queries) is what actually tests that.
    self_check = float(np.mean([
        float(np.dot(e / (np.linalg.norm(e) + 1e-9), direction)) for e in pos_emb
    ]))

    DIRECTIONS[direction_id] = {
        "id": direction_id, "name": req.name, "vector": direction,
        "positive_examples": req.positive_examples, "negative_examples": req.negative_examples,
    }
    return {"direction_id": direction_id, "self_check": self_check}


@router.get("/directions")
def list_directions():
    return [{"id": d["id"], "name": d["name"]} for d in DIRECTIONS.values()]


@router.get("/{direction_id}/export")
def export_direction(direction_id: str):
    entry = DIRECTIONS.get(direction_id)
    if not entry:
        raise HTTPException(404, "Steering direction not found")

    vector_literal = np.array2string(
        entry["vector"], separator=", ", threshold=entry["vector"].size + 1, max_line_width=100
    )

    snippet = f'''"""
Steering direction exported from VECTOR//CONTROL.
  name:      {entry["name"]}
  model:     {MODEL_NAME}
  built from {len(entry["positive_examples"])} positive / {len(entry["negative_examples"])} negative examples

Drop this file into your own app — no dependency on this platform.
A production integration should also validate embedding dimension and
model compatibility before applying this vector (it was built for the
model named above; using it with a different model's embeddings is
meaningless).
"""

import numpy as np

MODEL_NAME = "{MODEL_NAME}"

DIRECTION = np.array({vector_literal})


def apply_steering(embedding: np.ndarray, direction: np.ndarray = DIRECTION, alpha: float = 1.0) -> np.ndarray:
    modified = embedding + alpha * direction
    norm = np.linalg.norm(modified)
    if norm == 0:
        return embedding
    return modified / norm


if __name__ == "__main__":
    # Example: steer a single embedding you already computed elsewhere.
    # from sentence_transformers import SentenceTransformer
    # model = SentenceTransformer(MODEL_NAME)
    # e = model.encode("your text here")
    # steered = apply_steering(e, DIRECTION, alpha=1.5)
    pass
'''
    return Response(
        content=snippet, media_type="text/x-python",
        headers={"Content-Disposition": f'attachment; filename="{entry["name"]}_direction.py"'},
    )
