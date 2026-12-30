"""VECTOR//CONTROL — Embedding Intelligence & Control Platform
FastAPI backend entrypoint.

Run from inside this `backend/` directory:
    uvicorn main:app --reload --port 8000
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routers import datasets, diagnostics, embeddings, experiments, steering

app = FastAPI(
    title="VECTOR//CONTROL",
    description="Inspect. Diagnose. Steer. Evaluate. — an embedding intelligence and control platform.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(datasets.router, prefix="/api/datasets", tags=["datasets"])
app.include_router(embeddings.router, prefix="/api/embeddings", tags=["embeddings"])
app.include_router(diagnostics.router, prefix="/api/diagnostics", tags=["diagnostics"])
app.include_router(steering.router, prefix="/api/steering", tags=["steering"])
app.include_router(experiments.router, prefix="/api/experiments", tags=["experiments"])


@app.get("/")
def root():
    return {"status": "ok", "name": "VECTOR//CONTROL API"}
