"""Module 3 — Embedding Diagnostics.

Implements the five diagnostics from spec section 6.2:
  A. Semantic overlap detection
  B. Outlier detection
  C. Nearest-neighbour analysis (delegated to similarity_service)
  D. Retrieval failure analysis
  E. Category-level similarity

Each function returns evidence (actual docs, actual scores), not just a
verdict — per section 6.3, the diagnostic engine must support any claim with
real nearest-neighbour results.
"""

import numpy as np

from services.similarity_service import cosine_similarity_matrix, nearest_neighbors


def category_similarity_matrix(embeddings: np.ndarray, categories: list[str]) -> dict:
    cats = sorted(set(categories))
    cat_idx = {c: [i for i, cc in enumerate(categories) if cc == c] for c in cats}
    sims = cosine_similarity_matrix(embeddings, embeddings)
    matrix = {}
    for c1 in cats:
        matrix[c1] = {}
        for c2 in cats:
            idx1, idx2 = cat_idx[c1], cat_idx[c2]
            sub = sims[np.ix_(idx1, idx2)]
            if c1 == c2 and len(idx1) > 1:
                mask = ~np.eye(len(idx1), dtype=bool)
                matrix[c1][c2] = float(sub[mask].mean())
            else:
                matrix[c1][c2] = float(sub.mean())
    return matrix


def detect_overlap(embeddings: np.ndarray, categories: list[str], texts: list[str], threshold: float = 0.6) -> list[dict]:
    sims = cosine_similarity_matrix(embeddings, embeddings)
    n = len(texts)
    pairs = []
    for i in range(n):
        for j in range(i + 1, n):
            if categories[i] != categories[j] and sims[i, j] >= threshold:
                pairs.append({
                    "doc_a": {"id": i, "text": texts[i], "category": categories[i]},
                    "doc_b": {"id": j, "text": texts[j], "category": categories[j]},
                    "similarity": float(sims[i, j]),
                })
    pairs.sort(key=lambda p: -p["similarity"])
    return pairs[:20]


def detect_outliers(embeddings: np.ndarray, categories: list[str], texts: list[str], z_thresh: float = -1.3) -> list[dict]:
    sims = cosine_similarity_matrix(embeddings, embeddings)
    cats = np.array(categories)
    outliers = []
    for c in sorted(set(categories)):
        idx = np.where(cats == c)[0]
        if len(idx) < 3:
            continue
        avg_sims = np.array([sims[i, [j for j in idx if j != i]].mean() for i in idx])
        mean, std = avg_sims.mean(), avg_sims.std() + 1e-9
        z = (avg_sims - mean) / std
        for k, i in enumerate(idx):
            if z[k] <= z_thresh:
                outliers.append({
                    "id": int(i), "text": texts[i], "category": c,
                    "avg_similarity_to_peers": float(avg_sims[k]), "z_score": float(z[k]),
                })
    return outliers


def retrieval_failures(query_embeddings: np.ndarray, queries: list[dict], dataset_embeddings: np.ndarray,
                        categories: list[str], texts: list[str], k: int = 5) -> list[dict]:
    results = []
    for q_emb, q in zip(query_embeddings, queries):
        idx, sims = nearest_neighbors(q_emb, dataset_embeddings, k=k)
        ranked = [{"id": int(i), "text": texts[i], "category": categories[i], "similarity": float(s)}
                  for i, s in zip(idx, sims)]
        expected = q["expected_category"]
        top1_correct = bool(ranked and ranked[0]["category"] == expected)
        explanation = None
        if not top1_correct and ranked:
            wrong_cat = ranked[0]["category"]
            explanation = (
                f"For the query '{q['query']}', a '{wrong_cat}' document ranks above the expected "
                f"'{expected}' document. Investigate the distinction between '{wrong_cat}' and "
                f"'{expected}' before applying a steering transformation."
            )
        results.append({
            "query": q["query"], "expected_category": expected,
            "top1_correct": top1_correct, "ranked_results": ranked, "explanation": explanation,
        })
    return results
