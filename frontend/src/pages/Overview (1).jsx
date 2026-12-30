import { useEffect, useState } from "react";
import api from "../api";

const WORKFLOW = [
  { step: 1, icon: "◉", title: "Load Data", desc: "Upload CSV/JSON or use the demo dataset", page: "datasets" },
  { step: 2, icon: "◈", title: "Explore", desc: "Visualize the semantic space in 2D/3D", page: "explorer" },
  { step: 3, icon: "⊘", title: "Diagnose", desc: "Find overlap, outliers, and retrieval failures", page: "diagnostics" },
  { step: 4, icon: "⟐", title: "Steer", desc: "Build a contrastive direction to reshape search", page: "studio" },
  { step: 5, icon: "△", title: "Evaluate", desc: "Measure steered vs. baseline with real metrics", page: "experiments" },
];

export default function Overview({ datasetId, onNavigate }) {
  const [info, setInfo] = useState(null);

  useEffect(() => {
    if (!datasetId) { setInfo(null); return; }
    api.get(`/datasets/${datasetId}`).then((res) => setInfo(res.data));
  }, [datasetId]);

  return (
    <div className="page-enter max-w-4xl">
      {/* Hero */}
      <div className="relative mb-10 overflow-hidden rounded-2xl p-8 glass-card">
        {/* Gradient orbs */}
        <div className="absolute -top-16 -right-16 w-48 h-48 bg-violet-600/20 rounded-full blur-3xl" />
        <div className="absolute -bottom-10 -left-10 w-36 h-36 bg-blue-500/15 rounded-full blur-3xl" />

        <div className="relative z-10">
          <h1 className="text-3xl font-bold mb-2">
            <span className="text-gradient">Embedding Intelligence</span>
          </h1>
          <p className="text-gray-400 text-sm leading-relaxed max-w-xl">
            Connect an embedding model and dataset, explore the semantic space,
            identify retrieval problems, experiment with vector steering, and
            measure the impact — all in one platform.
          </p>

          {!datasetId && (
            <button
              onClick={() => onNavigate && onNavigate("datasets")}
              className="btn-primary mt-5"
            >
              Get started — load a dataset →
            </button>
          )}
        </div>
      </div>

      {/* Stats row */}
      {info && (
        <div className="animate-fadeUp grid grid-cols-4 gap-4 mb-10">
          <StatCard icon="📄" label="Documents" value={info.num_documents} color="violet" />
          <StatCard icon="🏷" label="Categories" value={info.categories.length} color="blue" />
          <StatCard icon="📐" label="Dimensions" value={info.embedding_dim ?? "—"} color="emerald" />
          <StatCard icon="🤖" label="Model" value={info.model ?? "—"} small color="amber" />
        </div>
      )}

      {/* Who is this for */}
      <div className="glass-card p-6 mb-10 animate-fadeUp delay-100">
        <div className="section-header">
          <span>💡</span>
          <span>Who this is for</span>
        </div>
        <p className="text-sm text-gray-400 leading-relaxed">
          RAG and semantic-search developers debugging incorrect retrieval — e.g. a support
          chatbot that retrieves "how to exchange a product" when the user asked for a
          damaged-product refund. Build a steering direction, test it, and export it — in minutes.
        </p>
      </div>

      {/* Workflow */}
      <div className="mb-6">
        <div className="section-header">
          <span>🔄</span>
          <span>Workflow</span>
        </div>
        <div className="grid grid-cols-5 gap-3">
          {WORKFLOW.map((w, i) => (
            <button
              key={w.step}
              onClick={() => onNavigate && onNavigate(w.page)}
              className={`group stat-card text-left animate-fadeUp cursor-pointer`}
              style={{ animationDelay: `${i * 0.08}s` }}
            >
              <div className="text-xl mb-2 group-hover:animate-float">{w.icon}</div>
              <div className="text-xs font-semibold text-gray-200 mb-1">
                <span className="text-violet-500 mr-1">{w.step}.</span>{w.title}
              </div>
              <div className="text-[11px] text-gray-500 leading-relaxed">{w.desc}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Active dataset notice */}
      {info && (
        <div className="animate-fadeUp delay-300 mt-6 flex items-center gap-3 glass-card p-4">
          <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse-soft" />
          <span className="text-sm text-gray-400">
            Active dataset: <span className="text-violet-300 font-medium">{info.name}</span>
            <span className="text-gray-600 mx-2">·</span>
            <span className="text-gray-500">{info.num_documents} documents across {info.categories.length} categories</span>
          </span>
        </div>
      )}
    </div>
  );
}

function StatCard({ icon, label, value, small, color }) {
  const colorMap = {
    violet: "from-violet-500/10 to-violet-600/5",
    blue: "from-blue-500/10 to-blue-600/5",
    emerald: "from-emerald-500/10 to-emerald-600/5",
    amber: "from-amber-500/10 to-amber-600/5",
  };
  const textMap = {
    violet: "text-violet-300",
    blue: "text-blue-300",
    emerald: "text-emerald-300",
    amber: "text-amber-300",
  };
  return (
    <div className={`stat-card bg-gradient-to-br ${colorMap[color]}`}>
      <div className="text-sm mb-2">{icon}</div>
      <div className={small ? "text-sm font-bold break-all" : "text-2xl font-bold"}>
        <span className={textMap[color]}>{value}</span>
      </div>
      <div className="text-[11px] text-gray-500 mt-1 font-medium">{label}</div>
    </div>
  );
}
