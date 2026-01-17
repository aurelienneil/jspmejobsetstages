// utils/saveQuestionnaire.ts
import { collection, doc, setDoc, Timestamp } from "firebase/firestore";
import { Section ,ReportConfig} from "@/presentation/components/FormBuilder/BuiderPanel";
import { db } from "@/infrastructure/firebase/config";
interface QuestionnaireData {
  title: string;
  sections: Section[];
  reportConfig: ReportConfig;
  createdAt: any;
  updatedAt: any;
}

export const saveQuestionnaire = async (
  formName: string,
  sections: Section[],
  reportConfig: ReportConfig
) => {
  if (!formName.trim()) throw new Error("Le nom du questionnaire est requis.");

  try {
    const docRef = doc(collection(db, "questionnaires")); // Créé un nouvel ID automatiquement
    const data: QuestionnaireData = {
      title: formName,
      sections,
      reportConfig,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    };

    await setDoc(docRef, data);
    return { success: true, id: docRef.id };
  } catch (error) {
    console.error("Erreur lors de l'enregistrement du questionnaire :", error);
    return { success: false, error };
  }
};
