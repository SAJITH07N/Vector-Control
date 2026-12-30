"""In-memory store for datasets, steering directions, and experiments.

For a 4-hour build this intentionally skips SQLite (listed as the eventual
target in the product spec) in favor of a plain dict + process lifetime.
Swap this for a real DB later without touching the routers much, since they
only ever call new_id() and read/write these three dicts.
"""

import uuid

DATASETS = {}     # dataset_id -> {id, name, documents, categories, embeddings(np.ndarray|None), model}
DIRECTIONS = {}   # direction_id -> {id, name, vector(np.ndarray), positive_examples, negative_examples}
EXPERIMENTS = {}  # experiment_id -> full experiment record (JSON-serializable)


def new_id(prefix: str) -> str:
    return f"{prefix}_{uuid.uuid4().hex[:8]}"
