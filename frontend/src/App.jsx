import { useState } from "react";
import Sidebar from "./components/Sidebar";
import Overview from "./pages/Overview";
import Datasets from "./pages/Datasets";
import Explorer from "./pages/Explorer";
import Diagnostics from "./pages/Diagnostics";
import VectorStudio from "./pages/VectorStudio";
import Experiments from "./pages/Experiments";

const DEFAULT_QUERIES = [
  { query: "Damaged product refund", expected_category: "Refund" },
  { query: "Exchange an unused product", expected_category: "Exchange" },
  { query: "Track my parcel", expected_category: "Tracking" },
  { query: "Cancel my purchase", expected_category: "Cancellation" },
  { query: "Late delivery complaint", expected_category: "Complaint" },
];

export default function App() {
  const [page, setPage] = useState("overview");
  const [datasetId, setDatasetId] = useState(null);
  const [directionId, setDirectionId] = useState(null);
  const [queries, setQueries] = useState(DEFAULT_QUERIES);

  return (
    <div className="flex h-screen bg-graphite text-gray-100">
      <Sidebar active={page} onNavigate={setPage} />
      <main className="flex-1 overflow-y-auto p-8">
        {page === "overview" && <Overview datasetId={datasetId} onNavigate={setPage} />}
        {page === "datasets" && <Datasets datasetId={datasetId} setDatasetId={setDatasetId} />}
        {page === "explorer" && <Explorer datasetId={datasetId} />}
        {page === "diagnostics" && (
          <Diagnostics datasetId={datasetId} queries={queries} setQueries={setQueries} />
        )}
        {page === "studio" && (
          <VectorStudio datasetId={datasetId} directionId={directionId} setDirectionId={setDirectionId} />
        )}
        {page === "experiments" && (
          <Experiments datasetId={datasetId} directionId={directionId} queries={queries} />
        )}
      </main>
    </div>
  );
}
