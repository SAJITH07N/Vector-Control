"""Module 2: dimensionality reduction for the Semantic Explorer.

PCA only, per the spec's own guidance to start simple under time pressure
("Start with PCA because it is simpler. Add UMAP if time permits.", section
5.2). Swap in UMAP here later without touching any router if you want the
nonlinear view back.
"""

import numpy as np
from sklearn.decomposition import PCA


def project_with_variance(embeddings: np.ndarray, n_components: int = 2):
    """PCA projection to 2 or 3 dimensions (spec section 5.3: 2D and 3D scatter),
    plus how much of the embedding space's total variance each plotted axis
    actually accounts for — so the Explorer can label "PC 1" with a real number
    instead of a bare, unexplained name (e.g. "PC 1 — 34% of variance")."""
    requested = n_components
    n_samples, n_features = embeddings.shape
    actual = max(1, min(n_components, n_samples - 1, n_features))
    pca = PCA(n_components=actual, random_state=0)
    coords = pca.fit_transform(embeddings)
    variance_ratio = list(pca.explained_variance_ratio_)
    # pad with zero columns (and 0% variance) if the dataset is too small/low-dim
    # for the requested dims
    while coords.shape[1] < requested:
        coords = np.column_stack([coords, np.zeros(len(coords))])
        variance_ratio.append(0.0)
    return coords, variance_ratio


def project(embeddings: np.ndarray, n_components: int = 2) -> np.ndarray:
    """PCA projection only, no variance info. Kept for callers that don't need it."""
    coords, _ = project_with_variance(embeddings, n_components)
    return coords


def project_2d(embeddings: np.ndarray) -> np.ndarray:
    """Kept for backwards compatibility."""
    return project(embeddings, n_components=2)
