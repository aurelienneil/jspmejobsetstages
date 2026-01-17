"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";
import { useParams, useRouter } from "next/navigation";
import { FaPlay, FaShareAlt, FaChevronDown } from "react-icons/fa";
import { fetchQuestionnaire } from "@/domain/utilities/questionnaireService";
import { createSharedLink } from "@/domain/utilities/shareLinks";
import { auth } from "@/infrastructure/firebase/config";
import { User } from "firebase/auth";
import { Loader } from "lucide-react";
import OutilResponsesTab from "./outilsResponseGestion";

interface OutilDashboardProps {
  outil: any;
}

export default function OutilDashboard({ outil }: OutilDashboardProps) {
  const [tab, setTab] = useState<"actions" | "analytics">("actions");
  const [questionnaires, setQuestionnaires] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingLink,setLoadingLink]=useState(false)
  const [actualink,setActualink]=useState('')
  const router = useRouter();
  const { id } = useParams();
  const loadQuestionnaires = async () => {
    try {
      setLoading(true);
      // TODO: call questionnaireService.fetchByOutilId(outil._id)

    const questionnaireIds = outil.configurations?.questionnaires || [];
// 1) Charger tous les questionnaires en parallèle
const loaded = await Promise.all(
  questionnaireIds.map(async (id: string) => {
    try {
      return await fetchQuestionnaire(id);
    } catch (e) {
      console.error("Erreur chargement questionnaire", id, e);
      return null;
    }
  })
);

// 2) Supprimer les nulls
const filtered = loaded.filter(q => q !== null);

// 3) Supprimer les doublons via Map (clé = _id)
const uniqueQuestions = Array.from(
  new Map(filtered.map(q => [q._id, q])).values()
);
// 4) Retour
setQuestionnaires(uniqueQuestions); 
return uniqueQuestions;

          

    } catch (err) {
      toast.error("Erreur de chargement des questionnaires");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQuestionnaires();
  }, []);

const createLink = async (q: any) => {
  const user=auth.currentUser
  if (!user) {
    toast.error("Vous devez être connecté pour créer un lien !");
    return;
  }
  setActualink(q._id)
  setLoadingLink(true);
  try {
  const res = await createSharedLink({questionnaireId:q._id,outilId:id as string,currentUser:auth.currentUser as User});
      // On construit l'URL publique du lien
      const url = `${window.location.origin}/qr/run/${q._id}?sharedLinkId=${res.linkId}`;
      navigator.clipboard.writeText(url);
      toast.success("Lien personnalisé copié !");
    } catch (err) {
      toast.error("Erreur lors de la création du lien :");
      setLoadingLink(false);
    } finally {
      setLoadingLink(false);
    }
  };

  const launchQuestionnaire = (q: any) => {
    router.push(`/qr/run/${q._id}`);
  };

  return (
    <div className="max-w-8xl mx-auto p-3">
      <h5 className="text-xl font-bold mb-4">{outil.title}</h5>
      <p className="text-gray-600 text-sm mb-8">{outil.description}</p>

      {/* TABS */}
      <div className="flex gap-6 border-b pb-2 mb-6">
        <button
          className={`pb-2 border-b-2 ${
            tab === "actions"
              ? "border-blue-600 text-blue-600"
              : "border-transparent text-gray-500"
          }`}
          onClick={() => setTab("actions")}
        >
          Actions
        </button>

        <button
          className={`pb-2 border-b-2 ${
            tab === "analytics"
              ? "border-blue-600 text-blue-600"
              : "border-transparent text-gray-500"
          }`}
          onClick={() => setTab("analytics")}
        >
          Données & Analyses
        </button>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -15 }}
        >
          {/* TAB ACTIONS */}
          {tab === "actions" && (
            <div className="space-y-6">
              {/* liste des questionnaires */}
              {loading ? (
                <div className="flex justify-center py-10">
                  <div className="animate-spin h-8 w-8 border-4 border-blue-500 border-t-transparent rounded-full"></div>
                </div>
              ) : questionnaires.length === 0 ? (
                <p className="text-gray-500">Aucun questionnaire pour cet outil.</p>
              ) : (
                <div className="space-y-4">
                  {questionnaires.map(q => (
                    <motion.div
                      key={q._id}
                      className="border rounded-xl p-5 shadow-sm flex flex-col gap-3"
                    >
                      <div className="flex justify-between items-center">
                        <h3 className="font-semibold text-lg">{q.title}</h3>
                        <FaChevronDown className="text-gray-400" />
                      </div>

                      <p className="text-gray-500 text-sm">{q.description}</p>

                      <div className="flex gap-3">
                        <button
                          onClick={() => launchQuestionnaire(q)}
                          className="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded text-sm flex items-center justify-center gap-2"
                        >
                          <FaPlay /> Lancer
                        </button>
                        {(actualink==q._id && loadingLink)?
                        <div className=" flex-1 gap-2 items-center text-sm flex justify-center">
                          <Loader/>
                        </div>:
                        <button
                        onClick={() => createLink(q)}
                        className="flex-1 bg-gray-700 hover:bg-gray-900 text-white px-3 py-2 rounded text-sm flex items-center justify-center gap-2"
                        >
                          <FaShareAlt /> Lien
                        </button>
                        }
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB ANALYTICS */}
          {tab === "analytics" && (
            <div>
              {/* FUTURE COMPONENT */}
              <div className="border p-6 rounded-xl shadow bg-gray-50">
              <OutilResponsesTab outilId={ id as string}/>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
