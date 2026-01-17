'use client';

import { useEffect, useState } from "react";
import { fetchOutils } from "@/domain/utilities/outilsServices";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { FaTrash, FaExternalLinkAlt } from "react-icons/fa";
import toast from "react-hot-toast";
import { removeToolFromUser } from "@/domain/utilities/userService";

interface Outil {
  _id: string;
  title: string;
  description?: string;
  configurations?: any;
}

export default function MesOutilsManager({ outilsIds }: { outilsIds: string[] }) {
  const [outils, setOutils] = useState<Outil[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const router = useRouter();

  const loadOutils = async () => {
    try {
      setLoading(true);
      const all = (await fetchOutils()) as Outil[];

      // Ne garder que les outils appartenant au user
      const filtered = all.filter(o => outilsIds.includes(o._id));

      setOutils(filtered);
    } catch (err) {
      toast.error("Erreur de chargement");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOutils();
  }, [outilsIds]);

  const handleRemove = async (id: string) => {
    try {
      setActionLoading(id);
      await removeToolFromUser(id);
      setOutils(prev => prev.filter(o => o._id !== id));
      toast.success("Outil retiré");
    } catch {
      toast.error("Erreur lors de la suppression");
    } finally {
      setActionLoading(null);
    }
  };

  if (loading)
    return (
      <div className="flex justify-center py-10">
        <div className="animate-spin h-8 w-8 border-4 border-blue-500 border-t-transparent rounded-full"></div>
      </div>
    );

  if (outils.length === 0)
    return <p className="text-gray-500 text-center py-8">Aucun outil dans votre espace.</p>;

  return (
    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
      {outils.map(outil => (
        <motion.div
          key={outil._id}
          whileHover={{ scale: 1.02 }}
          className="bg-white rounded-xl shadow p-5 border relative flex flex-col"
        >
          <h2 className="text-xl font-semibold text-gray-900">{outil.title}</h2>
          <p className="text-gray-600 text-sm mt-1 flex-1">
            {outil.description || "Aucune description"}
          </p>

          <div className="flex gap-3 mt-4">
            {/* bouton ouvrir */}
            <button
              onClick={() => router.push(`outils/${outil._id}`)}
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded text-sm flex items-center justify-center gap-2"
            >
              <FaExternalLinkAlt className="text-xs" />
              Ouvrir
            </button>

            {/* bouton supprimer */}
            <button
              disabled={actionLoading === outil._id}
              onClick={() => handleRemove(outil._id)}
              className="bg-red-500 hover:bg-red-600 text-white px-3 py-2 rounded text-sm flex items-center justify-center"
            >
              {actionLoading === outil._id ? (
                <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full"></div>
              ) : (
                <FaTrash />
              )}
            </button>
          </div>
        </motion.div>
      ))}
    </div>
  );
}
