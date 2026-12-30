import { useEffect, useState } from "react";
import Plot from "react-plotly.js";
import api from "../api";

const DEFAULT_ALPHAS = "-2, -1, -0.5, 0, 0.5, 1, 1.5, 2";

export default function Experiments({ datasetId, directionId, queries }) {
  const [alpha, setAlpha] = useState(1.0);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState([]);

  const [alphasText, setAlphasText] = useState(DEFAULT_ALPHAS);
  const [sweep, setSweep] = useState(null);
  const [sweeping, setSweeping] = useState(false);

  const loadHistory = async () => {
    const res = await api.get("/experiments");
    setHistory(res.data);
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const run = async () => {
    setLoading(true);
    const res = await api.post("/experiments/run", { dataset_id: datasetId, direction_id: directionId, alpha, queries });
    setResult(res.data);
    setLoading(false);
    loadHistory();
  };

  const runSweep = async () => {
    const alphas = alphasText.split(",").map((s) => parseFloat(s.trim())).filter((n) => !Number.isNaN(n));
    if (alphas.length === 0) return;
    setSweeping(true);
    const res = await api.post("/experiments/sweep", { dataset_id: datasetId, direction_id: directionId, alphas, queries });
    setSweep(res.data);
    setSweeping(false);
  };

  const exportUrl = (id, format) => `${api.defaults.baseURL}/experiments/${id}/export?format=${format}`;

  if (!datasetId) return <p className="text-gray-500 text-sm">Load a dataset from Overview first.</p>;
  if (!directionId) return <p className="text-gray-500 text-sm">Create a steering direction in Vector Studio first.</p>;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-1">Experiments</h1>
      <p className="text-gray-400 mb-6 text-sm">
        Baseline vs. steered, on the same fixed benchmark queries. This is the proof, not just the chart.
      </p>

      {/* ---- Single-alpha run ---- */}
      <div className="flex items-center gap-4 mb-6 bg-panel border border-border rounded-xl p-4">
        <label className="text-xs text-gray-500">alpha</label>
        <input type="range" min="-2" max="2" step="0.25" value={alpha} onChange={(e) => setAlpha(parseFloat(e.target.value))} />
        <span className="text-xs w-10 text-right">{alpha.toFixed(2)}</span>
        <button onClick={run} disabled={loading} className="px-4 py-2 bg-violet-600 hover:bg-violet-500 disabled:opacity-50 rounded-lg text-sm font-medium">
          {loading ? "Running..." : "Run experiment"}
        </button>
      </div>

      {result && (
        <>
          <div className="bg-panel border border-border rounded-xl p-4 mb-6">
            <Plot
              data={[
                { x: Object.keys(result.baseline_metrics), y: Object.values(result.baseline_metrics), type: "bar", name: "Baseline", marker: { color: "#64748b" } },
                { x: Object.keys(result.steered_metrics), y: Object.values(result.steered_metrics), type: "bar", name: "Steered", marker: { color: "#7c3aed" } },
              ]}
              layout={{
                height: 340, barmode: "group",
                paper_bgcolor: "transparent", plot_bgcolor: "transparent",
                font: { color: "#cbd5e1" }, margin: { t: 10 },
                legend: { orientation: "h" },
                yaxis: { gridcolor: "#232534", range: [0, 1] },
              }}
              useResizeHandler style={{ width: "100%" }}
              config={{ displayModeBar: false }}
            />
          </div>

          <div className="grid grid-cols-2 gap-6 mb-8">
            <div>
              <h2 className="text-sm font-semibold text-gray-300 mb-2 uppercase tracking-wide">
                Per-category preservation check
              </h2>
              {result.preservation.map((p, i) => (
                <div key={i} className={`text-xs p-2 rounded-lg mb-1 ${p.regressed ? "bg-red-900/30 text-red-300" : "bg-emerald-900/20 text-emerald-300"}`}>
                  {p.category}: {p.baseline_score.toFixed(2)} → {p.steered_score.toFixed(2)}{p.regressed ? " (regression)" : ""}
                </div>
              ))}
            </div>
            <div>
              <h2 className="text-sm font-semibold text-gray-300 mb-2 uppercase tracking-wide">Embedding preservation</h2>
              <div className="text-xs text-gray-400">
                Cosine (original vs. steered query): <span className="text-violet-300 font-semibold">{result.cosine_preservation.toFixed(3)}</span>
              </div>
              <div className="text-xs text-gray-400 mt-1">
                Neighbourhood preservation (top-k overlap): <span className="text-violet-300 font-semibold">{(result.steered_metrics["neighbourhood_preservation"] * 100).toFixed(0)}%</span>
              </div>
              <div className="flex gap-3 mt-3">
                <a href={exportUrl(result.id, "json")} className="text-xs text-violet-400 underline">Export JSON</a>
                <a href={exportUrl(result.id, "csv")} className="text-xs text-violet-400 underline">Export CSV</a>
              </div>
            </div>
          </div>
        </>
      )}

      {/* ---- Controllability sweep (spec Experiment 1) ---- */}
      <div className="bg-panel border border-border rounded-xl p-4 mb-8">
        <h2 className="text-sm font-semibold text-gray-300 mb-2 uppercase tracking-wide">Controllability sweep</h2>
        <p className="text-xs text-gray-500 mb-3">
          Does steering strength produce a predictable change? Run every alpha below against the same
          queries and watch alignment with the direction increase — that's controllability, measured.
        </p>
        <div className="flex items-center gap-3 mb-4">
          <input
            className="flex-1 bg-graphite border border-border rounded-lg p-2 text-sm font-mono"
            value={alphasText}
            onChange={(e) => setAlphasText(e.target.value)}
          />
          <button onClick={runSweep} disabled={sweeping} className="px-4 py-2 bg-[#232534] hover:bg-[#2c2e3f] disabled:opacity-50 rounded-lg text-sm shrink-0">
            {sweeping ? "Running sweep..." : "Run sweep"}
          </button>
        </div>
        {sweep && (
          <Plot
            data={[
              { x: sweep.points.map((p) => p.alpha), y: sweep.points.map((p) => p.alignment_with_direction), type: "scatter", mode: "lines+markers", name: "Alignment with direction", line: { color: "#7c3aed" } },
              { x: sweep.points.map((p) => p.alpha), y: sweep.points.map((p) => p["ndcg@k"]), type: "scatter", mode: "lines+markers", name: "nDCG@k", line: { color: "#38bdf8" } },
              { x: sweep.points.map((p) => p.alpha), y: sweep.points.map((p) => p.cosine_preservation), type: "scatter", mode: "lines+markers", name: "Cosine preservation", line: { color: "#f59e0b" } },
              { x: sweep.points.map((p) => p.alpha), y: sweep.points.map((p) => p.neighbourhood_preservation), type: "scatter", mode: "lines+markers", name: "Neighbourhood preservation", line: { color: "#34d399" } },
            ]}
            layout={{
              height: 360, paper_bgcolor: "transparent", plot_bgcolor: "transparent",
              font: { color: "#cbd5e1" }, margin: { t: 10 },
              xaxis: { title: "alpha", gridcolor: "#232534", zerolinecolor: "#3a3d4d" },
              yaxis: { gridcolor: "#232534" },
              legend: { orientation: "h", y: -0.2 },
            }}
            useResizeHandler style={{ width: "100%" }}
            config={{ displayModeBar: false }}
          />
        )}
      </div>

      {/* ---- History ---- */}
      <div>
        <h2 className="text-sm font-semibold text-gray-300 mb-2 uppercase tracking-wide">Experiment history</h2>
        {history.length === 0 && <p className="text-xs text-gray-500">No experiments run yet.</p>}
        <div className="space-y-2">
          {history.map((h) => (
            <div key={h.id} className="bg-panel border border-border rounded-lg p-3 flex items-center justify-between text-xs">
              <div className="text-gray-400">
                <span className="text-violet-300">{h.id}</span> · alpha={h.alpha} · nDCG {h.baseline_metrics["ndcg@k"].toFixed(2)} → {h.steered_metrics["ndcg@k"].toFixed(2)}
                <span className="text-gray-600 ml-2">{h.created_at ? new Date(h.created_at).toLocaleTimeString() : ""}</span>
              </div>
              <div className="flex gap-3 shrink-0">
                <a href={exportUrl(h.id, "json")} className="text-violet-400 underline">JSON</a>
                <a href={exportUrl(h.id, "csv")} className="text-violet-400 underline">CSV</a>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
