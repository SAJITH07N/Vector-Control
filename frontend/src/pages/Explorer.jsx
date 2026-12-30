import { useEffect, useMemo, useState } from "react";
import Plot from "react-plotly.js";
import api from "../api";

export default function Explorer({ datasetId }) {
  const [points, setPoints] = useState([]);
  const [dims, setDims] = useState(2);
  const [selected, setSelected] = useState(null);
  const [neighbors, setNeighbors] = useState([]);
  const [searchText, setSearchText] = useState("");
  const [showOutliersOnly, setShowOutliersOnly] = useState(false);
  const [explainedVariance, setExplainedVariance] = useState([]);

  useEffect(() => {
    if (!datasetId) return;
    api.get("/embeddings/visualize", { params: { dataset_id: datasetId, dims } })
      .then((res) => {
        setPoints(res.data.points);
        setExplainedVariance(res.data.explained_variance || []);
      });
  }, [datasetId, dims]);

  const axisTitle = (axisIndex) => {
    const pct = explainedVariance[axisIndex];
    const base = `PC ${axisIndex + 1}`;
    return pct !== undefined ? `${base} — ${(pct * 100).toFixed(0)}% of variance` : base;
  };

  const matches = useMemo(() => {
    if (!searchText.trim()) return [];
    const q = searchText.toLowerCase();
    return points.filter((p) => p.text.toLowerCase().includes(q));
  }, [points, searchText]);

  const matchIds = new Set(matches.map((m) => m.id));

  if (!datasetId) return <EmptyState />;

  const visiblePoints = showOutliersOnly ? points.filter((p) => p.is_outlier) : points;
  const categories = [...new Set(visiblePoints.map((p) => p.category))];
  const outlierCount = points.filter((p) => p.is_outlier).length;

  const baseTraces = categories.map((cat) => {
    const pts = visiblePoints.filter((p) => p.category === cat);
    const common = {
      x: pts.map((p) => p.x), y: pts.map((p) => p.y),
      text: pts.map((p) => p.text), customdata: pts.map((p) => p.id),
      mode: "markers",
      name: cat,
      marker: {
        size: dims === 3 ? 6 : 11,
        opacity: pts.map((p) => (searchText && !matchIds.has(p.id) ? 0.12 : 0.85)),
      },
      hovertemplate: "%{text}<extra>" + cat + "</extra>",
    };
    if (dims === 3) return { ...common, z: pts.map((p) => p.z), type: "scatter3d" };
    return { ...common, type: "scatter" };
  });

  const outliers = visiblePoints.filter((p) => p.is_outlier);
  const outlierTrace = outliers.length > 0 ? {
    x: outliers.map((p) => p.x), y: outliers.map((p) => p.y),
    z: dims === 3 ? outliers.map((p) => p.z) : undefined,
    text: outliers.map((p) => p.text), customdata: outliers.map((p) => p.id),
    mode: "markers", name: "Outlier",
    type: dims === 3 ? "scatter3d" : "scatter",
    marker: { size: dims === 3 ? 9 : 16, color: "rgba(0,0,0,0)", line: { color: "#f59e0b", width: 2 }, symbol: "circle" },
    hovertemplate: "⚠ outlier: %{text}<extra></extra>",
    showlegend: true,
  } : null;

  const traces = outlierTrace ? [...baseTraces, outlierTrace] : baseTraces;

  const selectPoint = async (doc) => {
    setSelected(doc);
    const res = await api.post("/embeddings/search", { dataset_id: datasetId, query: doc.text, k: 6 });
    setNeighbors(res.data.results.filter((r) => r.id !== doc.id));
  };

  const onClick = (e) => {
    const pt = e.points[0];
    const doc = points.find((p) => p.id === pt.customdata);
    if (doc) selectPoint(doc);
  };

  const layoutCommon = {
    autosize: true, height: 560,
    paper_bgcolor: "transparent", plot_bgcolor: "transparent",
    font: { color: "#94a3b8", size: 11 },
    legend: { orientation: "h", y: -0.12, font: { size: 10 } },
    margin: { t: 10, l: 50, r: 10 },
  };

  const layout = dims === 3
    ? { ...layoutCommon, scene: {
        xaxis: { title: axisTitle(0), gridcolor: "#1e2030", backgroundcolor: "transparent" },
        yaxis: { title: axisTitle(1), gridcolor: "#1e2030", backgroundcolor: "transparent" },
        zaxis: { title: axisTitle(2), gridcolor: "#1e2030", backgroundcolor: "transparent" },
      } }
    : { ...layoutCommon,
        xaxis: { title: axisTitle(0), gridcolor: "#1e2030", zerolinecolor: "#1e2030" },
        yaxis: { title: axisTitle(1), gridcolor: "#1e2030", zerolinecolor: "#1e2030" },
      };

  return (
    <div className="page-enter">
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold mb-1">Semantic Explorer</h1>
          <p className="text-gray-500 text-sm max-w-xl">
            Each point is a document projected from 384 dimensions to {dims}D via PCA.
            Close together = semantically similar. Click any point to inspect it.
          </p>
        </div>
        {/* Quick stats */}
        <div className="flex gap-3 shrink-0">
          <div className="stat-card py-2 px-3 text-center">
            <div className="text-lg font-bold text-violet-300">{points.length}</div>
            <div className="text-[10px] text-gray-500">Points</div>
          </div>
          <div className="stat-card py-2 px-3 text-center">
            <div className="text-lg font-bold text-blue-300">{categories.length}</div>
            <div className="text-[10px] text-gray-500">Categories</div>
          </div>
          <div className="stat-card py-2 px-3 text-center">
            <div className="text-lg font-bold text-amber-300">{outlierCount}</div>
            <div className="text-[10px] text-gray-500">Outliers</div>
          </div>
        </div>
      </div>

      {/* Controls bar */}
      <div className="flex items-center gap-3 mb-5 glass-card p-3">
        <div className="relative flex-1">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-600 text-sm">🔍</span>
          <input
            className="w-full bg-black/20 border border-white/[0.06] rounded-xl pl-9 pr-3 py-2.5 text-sm text-gray-200 placeholder-gray-600"
            placeholder="Search for a record by text..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
          />
        </div>
        {searchText && (
          <span className="text-xs text-gray-500 shrink-0 px-2">
            {matches.length} match{matches.length !== 1 ? "es" : ""}
          </span>
        )}

        <div className="flex items-center gap-0.5 bg-black/20 border border-white/[0.06] rounded-xl p-1 shrink-0">
          <button onClick={() => setDims(2)} className={`px-4 py-1.5 rounded-lg text-xs font-medium transition-all ${dims === 2 ? "bg-violet-600 text-white shadow-lg shadow-violet-600/20" : "text-gray-500 hover:text-gray-300"}`}>2D</button>
          <button onClick={() => setDims(3)} className={`px-4 py-1.5 rounded-lg text-xs font-medium transition-all ${dims === 3 ? "bg-violet-600 text-white shadow-lg shadow-violet-600/20" : "text-gray-500 hover:text-gray-300"}`}>3D</button>
        </div>

        <label className="flex items-center gap-2 text-xs text-gray-500 shrink-0 cursor-pointer select-none hover:text-gray-300 transition-colors">
          <input type="checkbox" checked={showOutliersOnly} onChange={(e) => setShowOutliersOnly(e.target.checked)}
            className="accent-violet-500"
          />
          Outliers only
        </label>
      </div>

      {/* Variance info bar */}
      {explainedVariance.length > 0 && (
        <div className="flex items-center gap-4 mb-4 px-1">
          <span className="text-[11px] text-gray-600">Variance captured:</span>
          {explainedVariance.slice(0, dims).map((v, i) => (
            <div key={i} className="flex items-center gap-2">
              <span className="text-[11px] text-gray-500">PC {i+1}</span>
              <div className="w-24 h-1.5 bg-white/[0.04] rounded-full overflow-hidden">
                <div
                  className="h-full bg-violet-500 rounded-full transition-all duration-700"
                  style={{ width: `${Math.round(v * 100)}%` }}
                />
              </div>
              <span className="text-[11px] text-violet-300 font-medium">{(v * 100).toFixed(0)}%</span>
            </div>
          ))}
          <span className="text-[11px] text-gray-600">
            Total: {(explainedVariance.slice(0, dims).reduce((a, b) => a + b, 0) * 100).toFixed(0)}%
          </span>
        </div>
      )}

      {/* Main content */}
      <div className="grid grid-cols-3 gap-5">
        {/* Chart */}
        <div className="col-span-2 glass-card p-3 glow-violet">
          <Plot
            data={traces}
            layout={layout}
            onClick={onClick}
            useResizeHandler
            style={{ width: "100%" }}
            config={{ displayModeBar: false }}
          />
        </div>

        {/* Inspector panel */}
        <div className="glass-card p-5">
          {/* Search results */}
          {searchText && matches.length > 0 && (
            <div className="mb-5">
              <div className="section-header">
                <span>🔍</span>
                <span>Search results</span>
              </div>
              <ul className="space-y-1.5">
                {matches.slice(0, 6).map((m) => (
                  <li key={m.id}
                    className="text-xs bg-black/20 rounded-xl p-2.5 cursor-pointer hover:bg-violet-500/10 hover:border-violet-500/20 border border-transparent transition-all"
                    onClick={() => selectPoint(m)}
                  >
                    {m.is_outlier && <span className="text-amber-400">⚠ </span>}
                    <span className="text-gray-500">{m.category}</span>
                    <span className="text-gray-600 mx-1">·</span>
                    <span className="text-gray-300">{m.text}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Empty state */}
          {!selected && !searchText && (
            <div className="text-center py-16">
              <div className="text-3xl mb-3 opacity-20">◈</div>
              <p className="text-gray-500 text-sm">Click a point on the map or search to inspect it</p>
            </div>
          )}

          {/* Selected point detail */}
          {selected && (
            <div className="animate-fadeUp">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-2 h-2 rounded-full bg-violet-400" />
                <span className="text-sm font-semibold text-violet-300">{selected.category}</span>
                {selected.is_outlier && (
                  <span className="text-[10px] text-amber-400 border border-amber-500/30 rounded-full px-2 py-0.5 font-medium">
                    OUTLIER
                  </span>
                )}
              </div>
              <div className="text-sm mb-5 text-gray-200 leading-relaxed bg-black/20 rounded-xl p-3">
                {selected.text}
              </div>

              <div className="section-header">
                <span>🔗</span>
                <span>Nearest neighbours</span>
              </div>
              <ul className="space-y-2">
                {neighbors.map((n) => (
                  <li key={n.id} className="text-xs bg-black/20 rounded-xl p-3 border border-white/[0.03]">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-gray-500 font-medium">{n.category}</span>
                      <span className="text-violet-400 font-semibold">{n.score.toFixed(3)}</span>
                    </div>
                    <div className="text-gray-300 leading-relaxed">{n.text}</div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="page-enter flex flex-col items-center justify-center h-[60vh]">
      <div className="text-5xl mb-4 opacity-15">◈</div>
      <p className="text-gray-500 text-sm">Load a dataset from the Datasets page first.</p>
    </div>
  );
}
