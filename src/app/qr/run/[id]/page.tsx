"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { auth } from "@/infrastructure/firebase/config";
import { doc, getDoc, setDoc, serverTimestamp, collection } from "firebase/firestore";
import { db } from "@/infrastructure/firebase/config";
import { useSearchParams } from "next/navigation";


import toast from "react-hot-toast";
import FormRenderer from "@/presentation/components/formUser/components/formRenderer";
import { Section } from "@/presentation/components/FormBuilder/components/renderSummaryPreview";

// Interfaces
interface SharedLinkData {
  linkId: string;
  questionnaireId: string;
  outilId: string;
  createdBy: string;
  createdAt: any;
  useCount: number;
  lastUsed: any | null;
  active: boolean;
}

interface Questionnaire {
  _id: string;
  title: string;
  sections: any[];
  reportConfig: any;
  description?: string;
}

// Page props
interface QuestionnairePageProps {
  params: { id: string; sharedLinkId?: string };
}
interface ParamsType {
  id: string;

}
export default  function QuestionnairePage({ params }: QuestionnairePageProps) {
  const { id } = React.use<ParamsType>(params as any);
  const router = useRouter();
  const user =auth.currentUser
  const searchParams = useSearchParams();
  const [questionnaire, setQuestionnaire] = useState<Questionnaire | null>(null);
  const [sharedLink, setSharedLink] = useState<SharedLinkData | null>(null);
  const [report, setReport] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const sharedLinkId = searchParams.get("sharedLinkId") || undefined;

  // --- Charger questionnaire et sharedLink si présent ---

useEffect(() => {
  const loadData = async () => {
    setLoading(true);
    try {
      let sharedData: SharedLinkData | null = null;

      // Si un sharedLinkId est passé et défini
      if (sharedLinkId) {
        const linkDoc = await getDoc(doc(db, "sharedLinks", sharedLinkId));
        if (!linkDoc.exists()) {
          toast.error("Lien partagé invalide");
          router.push("/");
          return;
        }
        sharedData = linkDoc.data() as SharedLinkData;
        setSharedLink(sharedData);
      }

      const questionnaireDocId = sharedData?.questionnaireId || id;
      if (!questionnaireDocId) throw new Error("questionnaireId undefined");

      const qDoc = await getDoc(doc(db, "questionnaires", questionnaireDocId));
      if (!qDoc.exists()) {
        toast.error("Questionnaire introuvable");
        router.push("/");
        return;
      }
      setQuestionnaire({ _id: qDoc.id, ...(qDoc.data() as any) });
    } catch (err) {
      console.error("Erreur de chargement :", err);
      toast.error("Impossible de charger le questionnaire");
    } finally {
      setLoading(false);
    }
  };

  loadData();
}, [id, sharedLinkId]);



  // --- Fonction de soumission des réponses ---
  const handleSubmitResponses = async (answers: Record<string, any>) => {
    if (!questionnaire) return;

    setLoading(true);
    try {
      const timestamp = serverTimestamp();

      // --- Préparer les métadonnées ---
      const meta = {
        questionnaireId: questionnaire._id,
        outilId: sharedLink?.outilId || "direct",
        userId: user?.uid || "anonymous",
        sharedLinkId: sharedLinkId?sharedLinkId:null ,
        createdAt: timestamp,
      };

      // --- Enregistrer les réponses dans Firestore ---
      const responseDocRef = doc(collection(db, "questionnaireResponses"));
      await setDoc(responseDocRef, {
        ...meta,
        responses: answers,
        report: null,
      });
      // --- Appeler le engine pour traitement selon reportConfig ---
      const processedReport = processReport(answers, questionnaire.reportConfig);

      // --- Enregistrer le rapport dans le même document ---
      await setDoc(responseDocRef, {
        ...meta,
        responses: answers,
        report: processedReport,
      });

      setReport(processedReport);

      toast.success("Réponses enregistrées et rapport généré !");
    } catch (err) {
      console.error("Erreur lors de la soumission :", err);
      toast.error("Impossible d'enregistrer vos réponses.");
    } finally {
      setLoading(false);
    }
  };

  // --- Engine fictif pour traitement selon reportConfig ---
  const processReport = (answers: Record<string, any>, reportConfig: any) => {
    // Ici vous pouvez intégrer vos règles de calcul selon reportConfig
    // Exemple simple :
    return {
      totalQuestions: answers.length,
      timestamp: new Date(),
    };
  };

  // --- Render ---
  if (loading ) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="animate-spin h-10 w-10 border-4 border-blue-500 border-t-transparent rounded-full"></div>
      </div>
    );
  }

  if (!questionnaire) return <p>Questionnaire non trouvé.</p>;

  return (
    <div className="max-w-7xl mx-auto p-4">
      <h1 className="text-2xl font-bold mb-2">{questionnaire.title}</h1>
      {questionnaire.description && (
        <p className="text-gray-600 mb-4">{questionnaire.description}</p>
      )}
    <FormRenderer sections={questionnaire.sections as unknown as Section[]} onSubmit={(answers) => handleSubmitResponses(answers)}></FormRenderer>

      {/* Composant rapport */}
      {report && (
        <div className="mt-8">
          <h2 className="text-xl font-semibold mb-2">Rapport</h2>
        </div>
      )}
    </div>
  );
}
