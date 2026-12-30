import { useEffect, useState } from "react";
import api from "../api";

/** Editable labelled evaluation queries — spec lists this as a core input,
 * but it was previously hardcoded to 5 fixed queries with no UI. Shared
 * between Diagnostics (which runs retrieval-failure analysis against these)
 * and Experiments (which benchmarks baseline vs. steered against the same
 * set) via lifted state in App.jsx. */
export default function BenchmarkQueries({ datasetId, queries, setQueries }) {
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    if (!datasetId) return;
    api.get(`/datasets/${datasetId}`).then((res) => setCategories(res.data.categories));
  }, [datasetId]);

  const update = (i, field, value) => {
    const next = [...queries];
    next[i] = { ...next[i], [field]: value };
    setQueries(next);
  };

  const remove = (i) => setQueries(queries.filter((_, idx) => idx !== i));

  const add = () => setQueries([...queries, { query: "", expected_category: categories[0] || "" }]);

  return (
    <div className="bg-panel border border-border rounded-xl p-4 mb-6">
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-sm font-semibold text-gray-300 uppercase tracking-wide">Benchmark queries</h2>
        <button onClick={add} className="text-xs text-violet-400 underline">+ add query</button>
      </div>
      <p className="text-xs text-gray-500 mb-3">
        What Diagnostics and Experiments test against. Edit these to match your own data instead of the bundled defaults.
      </p>
      <div className="space-y-2">
        {queries.map((q, i) => (
          <div key={i} className="flex items-center gap-2">
            <input
              className="flex-1 bg-graphite border border-border rounded-lg p-2 text-xs"
              value={q.query}
              placeholder="query text"
              onChange={(e) => update(i, "query", e.target.value)}
            />
            <select
              className="bg-graphite border border-border rounded-lg p-2 text-xs"
              value={q.expected_category}
              onChange={(e) => update(i, "expected_category", e.target.value)}
            >
              {categories.map((c) => <option key={c} value={c}>{c}</option>)}
              {!categories.includes(q.expected_category) && q.expected_category && (
                <option value={q.expected_category}>{q.expected_category}</option>
              )}
            </select>
            <button onClick={() => remove(i)} className="text-xs text-red-400 px-2">✕</button>
          </div>
        ))}
      </div>
    </div>
  );
}
