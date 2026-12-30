"""Module 1 (partial): embedding generation.

Fixed to one local model per the spec's guidance (section 4.2) — don't change
the model and the steering method at the same time, or you can't tell which
one caused a result.
"""

import numpy as np
from sentence_transformers import SentenceTransformer

MODEL_NAME = "sentence-transformers/all-MiniLM-L6-v2"

_model = None


def get_model() -> SentenceTransformer:
    global _model
    if _model is None:
        _model = SentenceTransformer(MODEL_NAME)
    return _model


def embed_texts(texts: list[str]) -> np.ndarray:
    model = get_model()
    return np.asarray(model.encode(list(texts), convert_to_numpy=True, show_progress_bar=False))
