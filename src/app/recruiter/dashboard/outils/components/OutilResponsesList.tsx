"use client";

import { useEffect, useState, useMemo } from "react";
import { collection, query, where, orderBy, getDocs, deleteDoc, doc, Timestamp } from "firebase/firestore";
import { db } from "@/infrastructure/firebase/config";
import ResponseDetailsViewer from "./responseDetailViewer";

interface ResponseDoc {
  id: string;
  questionnaireId: string;
  createdAt: Timestamp;
  sharedLinkId: string | null;
  userId: string;
  responses: Record<string, any>;
}

export default function OutilResponsesList({ outilId }: { outilId: string }) {
  const [responses, setResponses] = useState<ResponseDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<ResponseDoc | null>(null);
  const [showQuestions, setShowQuestions] = useState(true);

  const [sortOrder, setSortOrder] = useState<"desc" | "asc">("desc");

  useEffect(() => {
    const load = async () => {
      const ref = collection(db, "questionnaireResponses");

      const q = query(
        ref,
        where("outilId", "==", outilId),
        orderBy("createdAt", "desc")
      );

      const snap = await getDocs(q);

      const list = snap.docs.map((d) => ({
        id: d.id,
        ...d.data(),
      })) as ResponseDoc[];

      setResponses(list);
      setLoading(false);
    };

    load();
  }, [outilId]);
  // ------------ TRI LOCAL ✔ ------------
  const sorted = useMemo(() => {
    return [...responses].sort((a, b) =>
      sortOrder === "desc" ? b.createdAt.nanoseconds - a.createdAt.nanoseconds : a.createdAt.nanoseconds - b.createdAt.nanoseconds
    );
  }, [responses, sortOrder]);
  // ------------ SUPPRESSION ✔ ------------
  const deleteResponse = async (id: string) => {
    await deleteDoc(doc(db, "questionnaireResponses", id));
    setResponses(responses.filter((r) => r.id !== id));
    setSelected(null);
  };

  // ------------ CONFERT UN APERÇU ✔ ------------
  const getPreview = (r: ResponseDoc) => {
    const keys = Object.keys(r.responses);
    if (keys.length === 0) return "Réponse vide";
    const first = r.responses[keys[0]];
    return typeof first === "string" ? first : JSON.stringify(first);
  };

  if (loading)
    return (
      <div className="flex justify-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );

  return (
    <div className="space-y-4">
      {/* TRI */}
      <div className="flex justify-end mb-2">
        <select
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value as "asc" | "desc")}
          className="p-2 border rounded"
        >
          <option value="desc">Les plus récents</option>
          <option value="asc">Les plus anciens</option>
        </select>
      </div>

      {/* LISTE */}
      {sorted.map((r, idx) => (
        <div
          key={r.id}
          onClick={() => setSelected(r)}
          className="p-4 bg-white rounded-md shadow hover:bg-gray-50 cursor-pointer"
        >
          <p className="font-semibold">Soumission #{idx + 1}</p>

          <p className="text-sm text-gray-600">
            Date : {new Date(r.createdAt.seconds*1000).toLocaleString()}
          </p>

          <p className="text-sm text-gray-500 truncate max-w-[90%]">
            Aperçu : <span className="italic">{getPreview(r)}</span>
          </p>

          <p className="text-sm">
            Source :{" "}
            {r.sharedLinkId ? (
              <span className="text-purple-600">Lien partagé</span>
            ) : (
              <span className="text-blue-600">Direct</span>
            )}
          </p>
        </div>
      ))}

      {sorted.length === 0 && (
        <p className="text-center text-gray-500">Aucune soumission pour cet outil.</p>
      )}

      {/* ------------ MODALE ✔ ------------ */}
        {selected && (
<div className="fixed inset-0 bg-black-100 bg-opacity-40 flex justify-center items-center mt-19 z-50">

  {/* Container principal plein écran */}
  <div className="bg-white w-full h-150 oveflow-scroll  max-w-none flex flex-col relative">

    {/* HEADER FIXE AVEC BOUTON FERMER */}
    <div className="flex items-center justify-between p-4 border-b bg-white shadow-md z-10">
      <h2 className="text-lg font-semibold">Détails de la réponse</h2>

      <button
        onClick={() => setSelected(null)}
        className="px-4 py-2 bg-gray-800 text-white rounded hover:bg-gray-700"
      >
        Fermer
      </button>
    </div>

    {/* CONTENU SCROLLABLE */}
    <div className="flex-1 overflow-y-auto p-4">
      <ResponseDetailsViewer
        questionnaireId={selected.questionnaireId}
        responses={selected.responses}
      />
    </div>

  </div>
</div>


      )}
    </div>
  );
}
