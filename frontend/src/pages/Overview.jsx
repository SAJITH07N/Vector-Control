import { useEffect, useState } from "react";
import api from "../api";

export default function Overview({ datasetId, onNavigate }) {
  const [info, setInfo] = useState(null);

  useEffect(() => {
    if (!datasetId) {
      setInfo(null);
      return;
    }
    api.get(`/datasets/${datasetId}`).then((res) => setInfo(res.data));
  }, [datasetId]);

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold mb-1">Overview</h1>
      <p className="text-gray-400 mb-6 text-sm leading-relaxed">
        A developer connects an embedding model and dataset, explores the
        semantic space, identifies problems, experiments with vector
        steering, and evaluates the results against a baseline.
      </p>

      <div className="bg-panel border border-border rounded-xl p-5 mb-6">
        <h2 className="text-sm font-semibold text-gray-200 mb-2">Who this is for</h2>
        <p className="text-xs text-gray-400 leading-relaxed">
          RAG and semantic-search developers debugging incorrect retrieval —
          e.g. a support chatbot that retrieves "how to exchange a product"
          when the user actually asked for a damaged-product refund.
        </p>
      </div>

      {!datasetId && (
        <div className="bg-panel border border-border rounded-xl p-5">
          <p className="text-sm text-gray-400 mb-3">No dataset loaded yet.</p>
          <button
            onClick={() => onNavigate && onNavigate("datasets")}
            className="px-4 py-2 bg-violet-600 hover:bg-violet-500 rounded-lg text-sm font-medium"
          >
            Go to Datasets →
          </button>
        </div>
      )}

      {info && (
        <>
          <div className="grid grid-cols-4 gap-4 mt-6">
            <Stat label="Documents" value={info.num_documents} />
            <Stat label="Categories" value={info.categories.length} />
            <Stat label="Embedding dims" value={info.embedding_dim ?? "—"} />
            <Stat label="Model" value={info.model ?? "—"} small />
          </div>
          <p className="text-sm text-gray-500 mt-6">
            Active dataset: <span className="text-violet-300">{info.name}</span>. Head to{" "}
            <span className="text-violet-300">Semantic Explorer</span> or{" "}
            <span className="text-violet-300">Diagnostics</span>.
          </p>
        </>
      )}
    </div>
  );
}

function Stat({ label, value, small }) {
  return (
    <div className="bg-panel border border-border rounded-xl p-4">
      <div className={small ? "text-sm font-semibold text-violet-300 break-all" : "text-2xl font-bold text-violet-300"}>
        {value}
      </div>
      <div className="text-xs text-gray-500 mt-1">{label}</div>
    </div>
  );
}
