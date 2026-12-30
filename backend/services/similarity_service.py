"""Module 3 support: cosine similarity primitives shared by diagnostics,
search, and evaluation. Similarity is always computed on the original
high-dimensional embeddings, never on 2D projected coordinates (section 5.2
of the spec explicitly warns a 2D projection distorts distances)."""

import numpy as np


def cosine_similarity_matrix(a: np.ndarray, b: np.ndarray) -> np.ndarray:
    a_norm = a / (np.linalg.norm(a, axis=1, keepdims=True) + 1e-9)
    b_norm = b / (np.linalg.norm(b, axis=1, keepdims=True) + 1e-9)
    return a_norm @ b_norm.T


def nearest_neighbors(query_emb: np.ndarray, corpus_emb: np.ndarray, k: int = 5):
    sims = cosine_similarity_matrix(query_emb[None, :], corpus_emb)[0]
    k = min(k, len(sims))
    top_idx = np.argsort(-sims)[:k]
    return top_idx, sims[top_idx]
