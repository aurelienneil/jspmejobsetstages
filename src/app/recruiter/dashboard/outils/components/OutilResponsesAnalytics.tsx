// components/OutilResponsesAnalytics.tsx
"use client";

import { useEffect, useState } from "react";
import { collection, query, where, orderBy, getDocs } from "firebase/firestore";
import { db } from "@/infrastructure/firebase/config";
import { Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

interface ResponseDoc {
  id: string;
  createdAt: number;
  sharedLinkId: string | null;
  responses: Record<string, any>;
}

export default function OutilResponsesAnalytics({ outilId }: { outilId: string }) {
  const [responses, setResponses] = useState<ResponseDoc[]>([]);
  const [loading, setLoading] = useState(true);

  const [filterSource, setFilterSource] = useState("all");
  const [startDate, setStartDate] = useState<string | null>(null);
  const [endDate, setEndDate] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      const ref = collection(db, "questionnaireResponses");
      const q = query(ref, where("outilId", "==", outilId), orderBy("createdAt", "desc"));

      const snap = await getDocs(q);
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() })) as ResponseDoc[];
      setResponses(list);
      setLoading(false);
    };
    load();
  }, [outilId]);

  if (loading)
    return (
      <div className="flex justify-center py-10">
        <div className="animate-spin h-12 w-12 rounded-full border-b-2 border-blue-600"></div>
      </div>
    );

  const filtered = responses.filter((r) => {
    if (filterSource === "direct" && r.sharedLinkId !== null) return false;
    if (filterSource === "link" && r.sharedLinkId === null) return false;

    const created = new Date(r.createdAt);
    if (startDate && created < new Date(startDate)) return false;
    if (endDate && created > new Date(endDate)) return false;

    return true;
  });

  // Préparer les données pour la bar chart : nombre de réponses par jour
  const responsesByDate: Record<string, number> = {};
  filtered.forEach((r) => {
    const date = new Date(r.createdAt).toLocaleDateString();
    responsesByDate[date] = (responsesByDate[date] || 0) + 1;
  });

  const chartData = {
    labels: Object.keys(responsesByDate),
    datasets: [
      {
        label: "Nombre de réponses",
        data: Object.values(responsesByDate),
        backgroundColor: "rgba(37, 99, 235, 0.7)",
        borderRadius: 4,
      },
    ],
  };

  return (
    <div className="space-y-6">
      {/* Filtres */}
      <div className="flex gap-4 p-3 bg-gray-50 rounded flex-wrap items-center">
        <div className="flex gap-2 items-center">
          <label className="text-sm">Du :</label>
          <input
            type="date"
            value={startDate ?? ""}
            onChange={(e) => setStartDate(e.target.value || null)}
            className="p-2 border rounded"
          />
        </div>

        <div className="flex gap-2 items-center">
          <label className="text-sm">Au :</label>
          <input
            type="date"
            value={endDate ?? ""}
            onChange={(e) => setEndDate(e.target.value || null)}
            className="p-2 border rounded"
          />
        </div>

        <select
          value={filterSource}
          onChange={(e) => setFilterSource(e.target.value)}
          className="p-2 border rounded"
        >
          <option value="all">Toutes sources</option>
          <option value="direct">Direct</option>
          <option value="link">Lien partagé</option>
        </select>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-3 gap-4">
        <div className="p-4 bg-white shadow rounded text-center">
          <h4 className="text-sm text-gray-600">Total</h4>
          <p className="text-2xl font-bold">{filtered.length}</p>
        </div>
        <div className="p-4 bg-white shadow rounded text-center">
          <h4 className="text-sm text-gray-600">Direct</h4>
          <p className="text-2xl font-bold">
            {filtered.filter((r) => r.sharedLinkId === null).length}
          </p>
        </div>
        <div className="p-4 bg-white shadow rounded text-center">
          <h4 className="text-sm text-gray-600">Lien partagé</h4>
          <p className="text-2xl font-bold">
            {filtered.filter((r) => r.sharedLinkId !== null).length}
          </p>
        </div>
      </div>

      {/* Bar Chart */}
      <div className="bg-white p-4 shadow rounded">
        <h4 className="font-semibold mb-2">Réponses par date</h4>
        <Bar data={chartData} options={{ responsive: true, plugins: { legend: { display: false } } }} />
      </div>

      {/* Résultats */}
     
    </div>
  );
}
