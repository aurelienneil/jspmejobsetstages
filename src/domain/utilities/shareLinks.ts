import { addDoc, collection, doc, getDocs, query, where, serverTimestamp, DocumentData } from "firebase/firestore";
import { User } from "firebase/auth";
import { db } from "@/infrastructure/firebase/config";

interface CreateSharedLinkParams {
  questionnaireId: string;
  outilId: string;
  currentUser: User; // user courant de Firebase Auth
}

interface SharedLink {
  linkId: string;
  questionnaireId: string;
  outilId: string;
  createdBy: string;
  createdAt: any;
  useCount: number;
  lastUsed: any | null;
  active: boolean;
}

export async function createSharedLink({ questionnaireId, outilId, currentUser }: CreateSharedLinkParams): Promise<SharedLink> {
  // Vérifier si un lien existe déjà pour ce questionnaire et cet utilisateur
  const q = query(
    collection(db, "sharedLinks"),
    where("questionnaireId", "==", questionnaireId),
    where("createdBy", "==", currentUser.uid)
  );

  const snapshot = await getDocs(q);
  if (!snapshot.empty) {
    const existingLink = snapshot.docs[0].data() as Omit<SharedLink, "linkId">;
    return { linkId: snapshot.docs[0].id, ...existingLink };
  }
console.log({
    questionnaireId,
    outilId,
    createdBy: currentUser.uid,
    createdAt: serverTimestamp(),
    useCount: 0,
    lastUsed: null,
    active: true
  })
  // Créer un nouveau lien
  const docRef = await addDoc(collection(db, "sharedLinks"), {
    questionnaireId,
    outilId,
    createdBy: currentUser.uid,
    createdAt: serverTimestamp(),
    useCount: 0,
    lastUsed: null,
    active: true
  });

  return {
    linkId: docRef.id,
    questionnaireId,
    outilId,
    createdBy: currentUser.uid,
    createdAt: serverTimestamp(),
    useCount: 0,
    lastUsed: null,
    active: true
  };
}
