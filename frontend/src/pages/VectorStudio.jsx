import { useState } from "react";
import api from "../api";

const DEFAULT_POSITIVE = [
  "Urgent refund request for a defective product",
  "Immediate technical assistance needed",
  "Critical delivery issue needs immediate attention",
  "High-priority customer complaint about packaging",
].join("\n");

const DEFAULT_NEGATIVE = [
  "General product enquiry about specifications",
  "Routine information request about store hours",
  "Non-urgent delivery question",
  "Low-priority customer feedback",
].join("\n");

export default function VectorStudio({ datasetId, directionId, setDirectionId }) {
  const [positive, setPositive] = useState(DEFAULT_POSITIVE);
  const [negative, setNegative] = useState(DEFAULT_NEGATIVE);
  const [alpha, setAlpha] = useState(1.0);
  const [query, setQuery] = useState("How can I get a refund for a damaged product?");
  const [baseline, setBaseline] = useState([]);
  const [steered, setSteered] = useState([]);
  const [status, setStatus] = useState(null);

  const createDirection = async () => {
    const res = await api.post("/steering/create", {
      name: "custom",
      positive_examples: positive.split("\n").map((s) => s.trim()).filter(Boolean),
      negative_examples: negative.split("\n").map((s) => s.trim()).filter(Boolean),
    });
    setDirectionId(res.data.direction_id);
    setStatus(`Direction ready — alignment with its own examples: ${res.data.self_check.toFixed(2)}`);
  };

  const exportDirection = () => {
    window.open(`${api.defaults.baseURL}/steering/${directionId}/export`, "_blank");
  };

  const compare = async () => {
    const b = await api.post("/embeddings/search", { dataset_id: datasetId, query, k: 6 });
    setBaseline(b.data.results);
    const s = await api.post("/embeddings/search", {
      dataset_id: datasetId, query, k: 6, direction_id: directionId, alpha,
    });
    setSteered(s.data.results);
  };

  if (!datasetId) return <p className="text-gray-500 text-sm">Load a dataset from Overview first.</p>;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-1">Vector Studio</h1>
      <p className="text-gray-400 mb-6 text-sm">
        Define a contrastive direction from positive/negative examples, dial its strength, and watch the search re-rank live.
      </p>

      <div className="grid grid-cols-2 gap-6 mb-4">
        <div>
          <label className="text-xs text-gray-500 uppercase tracking-wide">Positive examples (one per line)</label>
          <textarea
            className="w-full h-28 bg-graphite border border-border rounded-lg p-2 text-sm mt-1 font-mono"
            value={positive}
            onChange={(e) => setPositive(e.target.value)}
          />
        </div>
        <div>
          <label className="text-xs text-gray-500 uppercase tracking-wide">Negative examples (one per line)</label>
          <textarea
            className="w-full h-28 bg-graphite border border-border rounded-lg p-2 text-sm mt-1 font-mono"
            value={negative}
            onChange={(e) => setNegative(e.target.value)}
          />
        </div>
      </div>

      <div className="flex items-center gap-3 mb-2">
        <button onClick={createDirection} className="px-4 py-2 bg-violet-600 hover:bg-violet-500 rounded-lg text-sm font-medium">
          Generate direction
        </button>
        {directionId && (
          <button onClick={exportDirection} className="px-4 py-2 bg-[#232534] hover:bg-[#2c2e3f] rounded-lg text-sm">
            Export direction (.py)
          </button>
        )}
      </div>
      {status && <p className="text-xs text-emerald-400 mb-4">{status}</p>}

      <div className="flex items-center gap-4 mb-6 bg-panel border border-border rounded-xl p-4">
        <input
          className="flex-1 bg-graphite border border-border rounded-lg p-2 text-sm"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search query"
        />
        <label className="text-xs text-gray-500">alpha</label>
        <input type="range" min="-2" max="2" step="0.25" value={alpha} onChange={(e) => setAlpha(parseFloat(e.target.value))} />
        <span className="text-xs w-10 text-right">{alpha.toFixed(2)}</span>
        <button
          onClick={compare}
          disabled={!directionId}
          className="px-4 py-2 bg-[#232534] hover:bg-[#2c2e3f] disabled:opacity-40 rounded-lg text-sm"
        >
          Compare
        </button>
      </div>

      <div className="grid grid-cols-2 gap-6">
        <ResultList title="Baseline (alpha = 0)" results={baseline} />
        <ResultList title={`Steered (alpha = ${alpha.toFixed(2)})`} results={steered} baselineIds={baseline.map((r) => r.id)} />
      </div>
    </div>
  );
}

function ResultList({ title, results, baselineIds }) {
  return (
    <div className="bg-panel border border-border rounded-xl p-4">
      <div className="text-sm font-semibold text-gray-300 mb-2">{title}</div>
      <ul className="space-y-2">
        {results.map((r) => {
          const isNew = baselineIds && !baselineIds.includes(r.id);
          return (
            <li key={r.id} className="text-xs bg-graphite rounded-lg p-2 flex justify-between items-center gap-2">
              <span>
                <span className="text-gray-500">{r.category}</span> · {r.text}
              </span>
              <span className="flex items-center gap-2 shrink-0">
                <span className="text-violet-400">{r.score.toFixed(2)}</span>
                {isNew && (
                  <span className="text-emerald-400 text-[10px] border border-emerald-600 rounded-full px-2">NEW</span>
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
