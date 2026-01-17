'use client';

import { useEffect, useState } from 'react';
import { fetchOutils } from '@/domain/utilities/outilsServices';

import { motion, AnimatePresence } from 'framer-motion';
import { FaTools, FaFolderOpen, FaCrown } from 'react-icons/fa';
import toast from 'react-hot-toast';
import { addToolToUser, fetchCurrentUser } from '@/domain/utilities/userService';
import MesOutilsManager from './components/MesOutilsManager';

interface Outil {
  _id: string;
  title: string;
  description?: string;
  configurations?: any;
  createdAt: any;
  updatedAt: any;
}

export default function OutilsEntreprisePage() {
  const [outils, setOutils] = useState<Outil[]>([]);
  const [myTools, setMyTools] = useState<string[]>([]);
  const [tab, setTab] = useState<"presentation" | "mesOutils">("presentation");
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [user, setUser] = useState<any>(null);

  // 🔥 Vérifie si l’utilisateur est premium
  const isPremium = user?.subscriptionStatus?.isPremium === true;

  const loadData = async () => {
    try {
      setLoading(true);
      const currentUser = await fetchCurrentUser();
      setUser(currentUser);
      setMyTools(currentUser?.outilsUtilises || []);

      const data = await fetchOutils();
      const filteredData = data.filter((e: any) =>
        e?.configurations?.visibility?.includes("public") ||
        e?.configurations?.visibility?.includes("recruteurs")
      );

      setOutils(filteredData as any);
    } catch (err) {
      console.error(err);
      toast.error("Erreur de chargement des outils");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleUseOutil = async (outil: Outil) => {
    const premium = outil?.configurations?.isPaid === true;

    // ⛔ Outil premium → l’utilisateur doit être premium
    if (premium && !isPremium) {
      toast.error(
        "Cet outil est réservé aux utilisateurs PREMIUM.\nContactez le support si vous avez un problème.",
        { duration: 4500 }
      );
      return;
    }

    try {
      setActionLoading(outil._id);
      await addToolToUser(outil._id);
      setMyTools(prev => [...prev, outil._id]);
      toast.success(`"${outil.title}" a été ajouté à vos outils ⭐`);
    } catch (err) {
      toast.error("Erreur lors de l'ajout de l’outil");
    } finally {
      setActionLoading(null);
    }
  };

  const tabs = [
    { key: "presentation", label: "Présentation des outils", icon: <FaTools /> },
    { key: "mesOutils", label: "Mes outils", icon: <FaFolderOpen /> },
  ] as const;

  return (
    <div className="max-w-7xl mx-auto p-8">
      <h1 className="text-3xl font-bold mb-6 text-gray-900">Outils d’Entreprise</h1>

      {/* TABS */}
      <div className="flex border-b mb-8">
        {tabs.map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`flex items-center gap-2 px-6 py-3 font-medium text-sm border-b-2 transition-colors
              ${tab === t.key
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'}
            `}
          >
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -15 }}
          transition={{ duration: 0.25 }}
          className="bg-white shadow-md rounded-xl p-6"
        >
          {/* PRESENTATION DES OUTILS */}
          {tab === "presentation" && (
            <>
              {loading ? (
                <div className="flex justify-center py-12">
                  <div className="animate-spin h-8 w-8 border-4 border-blue-500 border-t-transparent rounded-full"></div>
                </div>
              ) : outils.length === 0 ? (
                <p className="text-gray-500">Aucun outil disponible pour votre profil.</p>
              ) : (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {outils.map(outil => {
                    const premium = outil?.configurations?.isPaid === true;
                    const alreadyAdded = myTools.includes(outil._id);

                    return (
                      <motion.div
                        key={outil._id}
                        whileHover={{ scale: 1.02 }}
                        className="border rounded-lg shadow-sm p-5 hover:shadow-md transition relative"
                      >
                        {/* BADGE PREMIUM */}
                        {premium && (
                          <div className="absolute top-3 right-3 bg-yellow-400 text-black px-2 py-1 rounded text-xs font-bold flex items-center gap-1">
                            <FaCrown /> PREMIUM
                          </div>
                        )}

                        <h2 className="text-xl font-semibold text-gray-900">{outil.title}</h2>
                        <p className="text-gray-600 text-sm mt-1">{outil.description}</p>

                        <button
                          disabled={alreadyAdded || actionLoading === outil._id}
                          onClick={() => handleUseOutil(outil)}
                          className={`mt-4 px-4 py-2 text-white text-sm rounded w-full flex justify-center items-center gap-2
                            ${
                              alreadyAdded
                                ? "bg-green-600"
                                : premium && !isPremium
                                ? "bg-gray-400 cursor-not-allowed"
                                : "bg-blue-600 hover:bg-blue-700"
                            }
                          `}
                        >
                          {actionLoading === outil._id && (
                            <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full"></div>
                          )}

                          {alreadyAdded
                            ? "Déjà ajouté ✔"
                            : premium && !isPremium
                            ? "Réservé Premium"
                            : "Utiliser cet outil"}
                        </button>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* MES OUTILS */}
          {tab === "mesOutils" && (
            <div className="text-gray-700">
             <MesOutilsManager outilsIds={myTools}/>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
