"""Module 4 — Vector Steering Studio core math.

Implements exactly the formulas from the spec (section 7.2-7.5):
    mu_pos = mean(positive embeddings)
    mu_neg = mean(negative embeddings)
    v      = mu_pos - mu_neg
    v_hat  = v / ||v||
    e'     = normalize(e + alpha * v_hat)

This is a simple contrastive steering baseline — not proof the direction is a
clean, independent semantic property. That's exactly what the Experiments
module exists to test.
"""

import numpy as np


def compute_direction(pos_embeddings: np.ndarray, neg_embeddings: np.ndarray) -> np.ndarray:
    mu_pos = pos_embeddings.mean(axis=0)
    mu_neg = neg_embeddings.mean(axis=0)
    v = mu_pos - mu_neg
    norm = np.linalg.norm(v)
    if norm == 0:
        raise ValueError("Positive and negative examples produced a zero direction — pick more distinct examples.")
    return v / norm


def apply_steering(embedding: np.ndarray, direction: np.ndarray, alpha: float) -> np.ndarray:
    modified = embedding + alpha * direction
    norm = np.linalg.norm(modified)
    if norm == 0:
        return embedding
    return modified / norm


def apply_steering_batch(embeddings: np.ndarray, direction: np.ndarray, alpha: float) -> np.ndarray:
    modified = embeddings + alpha * direction[None, :]
    norms = np.linalg.norm(modified, axis=1, keepdims=True)
    norms[norms == 0] = 1.0
    return modified / norms


def combine_directions(directions: list[np.ndarray], alphas: list[float]) -> np.ndarray:
    """Weighted combination for multi-direction steering (spec section 7.5)."""
    combo = np.zeros_like(directions[0])
    for d, a in zip(directions, alphas):
        combo = combo + a * d
    return combo
