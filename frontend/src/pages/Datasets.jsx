import { useEffect, useRef, useState } from "react";
import api from "../api";

function extToFormat(filename) {
  const ext = filename.split(".").pop().toLowerCase();
  if (ext === "csv") return "csv";
  if (ext === "json") return "json";
  return "txt";
}

export default function Datasets({ datasetId, setDatasetId }) {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [preview, setPreview] = useState(null);
  const fileInputRef = useRef(null);

  const refresh = () => api.get("/datasets").then((res) => setList(res.data));

  useEffect(() => {
    refresh();
  }, [datasetId]);

  const loadSample = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.post("/datasets/load-sample");
      setDatasetId(res.data.dataset_id);
      refresh();
    } catch (e) {
      setError(e?.response?.data?.detail || e.message);
    } finally {
      setLoading(false);
    }
  };

  const onFileChosen = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const format = extToFormat(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      setPreview({ name: file.name, format, content: reader.result });
      setError(null);
    };
    reader.onerror = () => setError("Could not read that file.");
    reader.readAsText(file);
  };

  const uploadAndEmbed = async () => {
    if (!preview) return;
    setLoading(true);
    setError(null);
    try {
      const up = await api.post("/datasets/upload", { name: preview.name, content: preview.content, format: preview.format });
      await api.post("/embeddings/generate", { dataset_id: up.data.dataset_id });
      setDatasetId(up.data.dataset_id);
      setPreview(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      refresh();
    } catch (e) {
      setError(e?.response?.data?.detail || e.message);
    } finally {
      setLoading(false);
    }
  };

  const remove = async (id) => {
    await api.delete(`/datasets/${id}`);
    if (id === datasetId) setDatasetId(null);
    refresh();
  };

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-bold mb-1">Datasets</h1>
      <p className="text-gray-400 mb-6 text-sm">Upload, inspect, select, and manage datasets.</p>

      <div className="space-y-4 mb-8">
        <div>
          <h2 className="text-sm font-semibold text-gray-200 mb-2">Option A — bundled demo dataset</h2>
          <button onClick={loadSample} disabled={loading} className="px-4 py-2 bg-violet-600 hover:bg-violet-500 disabled:opacity-50 rounded-lg text-sm font-medium">
            {loading ? "Working..." : "Load sample dataset (Customer Support KB)"}
          </button>
        </div>

        <div className="text-center text-xs text-gray-600">— or —</div>

        <div>
          <h2 className="text-sm font-semibold text-gray-200 mb-2">Option B — upload your own</h2>
          <p className="text-xs text-gray-500 mb-2">
            Accepts <code>.csv</code> (columns: <code>text</code>, <code>category</code>), <code>.json</code>{" "}
            (array of <code>{"{text, category}"}</code>), or <code>.txt</code> (one record per line).
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.json,.txt"
            onChange={onFileChosen}
            className="text-xs text-gray-400 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-[#232534] file:text-gray-200 file:text-xs"
          />
          {preview && (
            <div className="mt-3 bg-graphite border border-border rounded-lg p-3">
              <div className="text-xs text-gray-400 mb-2">
                <span className="text-violet-300">{preview.name}</span> detected as <code>{preview.format}</code>
              </div>
              <pre className="text-[11px] text-gray-500 max-h-24 overflow-y-auto whitespace-pre-wrap">
                {preview.content.slice(0, 400)}{preview.content.length > 400 ? "..." : ""}
              </pre>
              <button onClick={uploadAndEmbed} disabled={loading} className="mt-2 px-4 py-2 bg-violet-600 hover:bg-violet-500 disabled:opacity-50 rounded-lg text-sm font-medium">
                {loading ? "Generating embeddings..." : "Upload and generate embeddings"}
              </button>
            </div>
          )}
        </div>
      </div>

      {error && <p className="text-red-400 mb-4 text-sm">{error}</p>}

      <h2 className="text-sm font-semibold text-gray-300 mb-2 uppercase tracking-wide">Your datasets</h2>
      {list.length === 0 && <p className="text-xs text-gray-500">None yet — load or upload one above.</p>}
      <div className="space-y-2">
        {list.map((d) => (
          <div key={d.id} className={`bg-panel border rounded-xl p-4 flex items-center justify-between ${d.id === datasetId ? "border-violet-500" : "border-border"}`}>
            <div>
              <div className="text-sm font-medium text-gray-200">
                {d.name} {d.id === datasetId && <span className="text-violet-400 text-xs ml-2">● active</span>}
              </div>
              <div className="text-xs text-gray-500 mt-1">
                {d.num_documents} documents · {d.categories.join(", ")} · {d.has_embeddings ? "embedded" : "not embedded yet"}
              </div>
            </div>
            <div className="flex gap-3 shrink-0">
              {d.id !== datasetId && (
                <button onClick={() => setDatasetId(d.id)} className="text-xs text-violet-400 underline">use this</button>
              )}
              <button onClick={() => remove(d.id)} className="text-xs text-red-400 underline">delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
