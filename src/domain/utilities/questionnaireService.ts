import { db } from "@/infrastructure/firebase/config";
import { ReportConfig, Section } from "@/presentation/components/FormBuilder/BuiderPanel";
import { getFirestore, collection, getDocs, doc, deleteDoc, getDoc, setDoc } from "firebase/firestore";

interface Questionnaire {
  title: string;
  sections: Section[];
  reportConfig: ReportConfig;
  createdAt: any;
  updatedAt: any;
}


//  Récupérer tous les questionnaires
export const fetchQuestionnaires = async () => {
  const questionnairesCol = collection(db, "questionnaires"); // Nom de ta collection
  const snapshot = await getDocs(questionnairesCol);
  const data = snapshot.docs.map(doc => ({ _id: doc.id, ...doc.data() }));
  return data;
};
// Fetch un questionnaire par ID
export const fetchQuestionnaire = async (id: string): Promise<Questionnaire> => {
  try {
    const docRef = doc(db, 'questionnaires', id);
    const docSnap = await getDoc(docRef);
    if (!docSnap.exists()) {
      throw new Error('Questionnaire non trouvé');
    }
    return {
      _id: docSnap.id,
      ...docSnap.data()
    } as unknown as Questionnaire;
  } catch (error) {
    console.error('Erreur lors du fetch du questionnaire:', error);
    throw error;
  }
};
//  Supprimer un questionnaire par ID
export const deleteQuestionnaire = async (id: string) => {
  const docRef = doc(db, "questionnaires", id);
  await deleteDoc(docRef);
};

//  Mettre à jour un questionnaire par ID
export const updateQuestionnaire = async (id: string, title: string, sections: Section[], reportConfig: ReportConfig) => {
  try {
    const docRef = doc(db, 'questionnaires', id);
    await setDoc(docRef, {
      title,
      sections,
      reportConfig,
      updatedAt: new Date()
    }, { merge: true }); // Utilise merge pour ne pas écraser les champs existants comme createdAt
  } catch (error) {
    console.error('Erreur lors de la mise à jour du questionnaire:', error);
    throw error;
  }
};