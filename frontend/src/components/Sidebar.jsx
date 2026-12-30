const NAV = [
  { key: "overview", label: "Overview" },
  { key: "datasets", label: "Datasets" },
  { key: "explorer", label: "Semantic Explorer" },
  { key: "diagnostics", label: "Diagnostics" },
  { key: "studio", label: "Vector Studio" },
  { key: "experiments", label: "Experiments" },
];

export default function Sidebar({ active, onNavigate }) {
  return (
    <aside className="w-60 bg-panel border-r border-border p-5 flex flex-col shrink-0">
      <div className="mb-8">
        <div className="text-lg font-bold tracking-tight text-white">
          VECTOR<span className="text-violet-400">//</span>CONTROL
        </div>
        <div className="text-xs text-gray-500 mt-1">Embedding Intelligence Platform</div>
        <div className="text-[10px] text-gray-600 mt-2 uppercase tracking-widest">
          Inspect · Diagnose · Steer · Evaluate
        </div>
      </div>
      <nav className="flex flex-col gap-1">
        {NAV.map((n) => (
          <button
            key={n.key}
            onClick={() => onNavigate(n.key)}
            className={`text-left px-3 py-2 rounded-lg text-sm transition ${
              active === n.key
                ? "bg-violet-600/20 text-violet-300 border border-violet-600/40"
                : "text-gray-400 hover:bg-white/5 border border-transparent"
            }`}
          >
            {n.label}
          </button>
        ))}
      </nav>
      <div className="mt-auto text-[11px] text-gray-600 leading-relaxed">
        A developer platform for inspecting, debugging, and steering
        embedding behaviour — with evidence, not just a visualization.
      </div>
    </aside>
  );
}
