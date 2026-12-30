"""Module 5 — standard IR metrics (spec section 8.3).

`flags` is a list of 0/1 relevance indicators in ranked order (1 = the doc at
that rank shares the expected category with the query).
"""

import numpy as np


def recall_at_k(flags: list[int], total_relevant: int, k: int) -> float:
    if total_relevant == 0:
        return 0.0
    return sum(flags[:k]) / total_relevant


def precision_at_k(flags: list[int], k: int) -> float:
    if k == 0:
        return 0.0
    return sum(flags[:k]) / k


def reciprocal_rank(flags: list[int]) -> float:
    for i, f in enumerate(flags):
        if f:
            return 1.0 / (i + 1)
    return 0.0


def dcg_at_k(flags: list[int], k: int) -> float:
    return sum(f / np.log2(i + 2) for i, f in enumerate(flags[:k]))


def ndcg_at_k(flags: list[int], k: int) -> float:
    dcg = dcg_at_k(flags, k)
    ideal = sorted(flags, reverse=True)
    idcg = dcg_at_k(ideal, k)
    return dcg / idcg if idcg > 0 else 0.0
