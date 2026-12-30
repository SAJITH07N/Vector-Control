import { useEffect, useState } from "react";
import api from "../api";
import BenchmarkQueries from "../components/BenchmarkQueries";

export default function Diagnostics({ datasetId, queries, setQueries }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  const run = async () => {
    setLoading(true);
    const res = await api.post("/diagnostics/analyze", { dataset_id: datasetId, queries });
    setData(res.data);
    setLoading(false);
  };

  useEffect(() => {
    if (datasetId) run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [datasetId]);

  if (!datasetId) return <p className="text-gray-500 text-sm">Load a dataset from Overview first.</p>;

  const failures = data ? data.retrieval_failures.filter((f) => !f.top1_correct) : [];

  return (
    <div>
      <h1 className="text-2xl font-bold mb-1">Diagnostics</h1>
      <p className="text-gray-400 mb-4 text-sm">
        Where retrieval is likely to go wrong on the fixed benchmark queries, with the evidence behind each flag.
      </p>

      <BenchmarkQueries datasetId={datasetId} queries={queries} setQueries={setQueries} />
      <button onClick={run} disabled={loading} className="px-4 py-2 bg-violet-600 hover:bg-violet-500 disabled:opacity-50 rounded-lg text-sm font-medium mb-6">
        {loading ? "Analyzing..." : "Re-run diagnostics"}
      </button>

      {data && (
        <div className="space-y-8">
          <Section title="Retrieval failures">
            {failures.length === 0 && (
              <p className="text-sm text-emerald-400">No top-1 failures on the labelled benchmark queries.</p>
            )}
            {failures.map((f, i) => (
              <div key={i} className="bg-panel border border-amber-700/40 rounded-xl p-4 mb-3">
                <div className="text-sm font-medium mb-1">
                  "{f.query}" <span className="text-gray-500">(expected: {f.expected_category})</span>
                </div>
                <p className="text-xs text-amber-300">{f.explanation}</p>
              </div>
            ))}
          </Section>

          <Section title="Semantic overlap between categories">
            {data.overlap_pairs.length === 0 && <p className="text-sm text-gray-500">No cross-category overlap above threshold.</p>}
            {data.overlap_pairs.length > 0 && (
              <table className="w-full text-xs">
                <tbody>
                  {data.overlap_pairs.slice(0, 8).map((p, i) => (
                    <tr key={i} className="border-b border-border">
                      <td className="py-2 pr-4 text-gray-400 whitespace-nowrap">{p.doc_a.category} ↔ {p.doc_b.category}</td>
                      <td className="py-2 pr-4">{p.doc_a.text}</td>
                      <td className="py-2 pr-4">{p.doc_b.text}</td>
                      <td className="py-2 text-violet-300 whitespace-nowrap">{p.similarity.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Section>

          <Section title="Category-level similarity">
            <CategoryMatrix matrix={data.category_similarity} />
          </Section>

          <Section title="Outliers">
            {data.outliers.length === 0 && <p className="text-sm text-gray-500">None detected.</p>}
            {data.outliers.map((o, i) => (
              <div key={i} className="text-xs text-gray-400 mb-1">
                <span className="text-violet-300">{o.category}</span> — {o.text} (z = {o.z_score.toFixed(2)})
              </div>
            ))}
          </Section>
        </div>
      )}
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div>
      <h2 className="text-sm font-semibold text-gray-300 mb-2 uppercase tracking-wide">{title}</h2>
      {children}
    </div>
  );
}

function CategoryMatrix({ matrix }) {
  const cats = Object.keys(matrix);
  return (
    <table className="text-xs border-collapse">
      <thead>
        <tr>
          <th></th>
          {cats.map((c) => (
            <th key={c} className="px-2 py-1 text-gray-500 font-normal">{c}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {cats.map((r) => (
          <tr key={r}>
            <td className="pr-2 text-gray-500 whitespace-nowrap">{r}</td>
            {cats.map((c) => {
              const v = matrix[r][c];
              return (
                <td key={c} className="w-14 h-8 text-center rounded" style={{ background: `rgba(124,58,237,${Math.max(v, 0)})` }}>
                  {v.toFixed(2)}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
