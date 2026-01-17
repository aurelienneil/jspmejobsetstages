// src/domain/utilities/outilService.ts

import { db } from "@/infrastructure/firebase/config"; // Assurez-vous que votre config Firebase est importée
import { collection, doc, getDoc, getDocs, deleteDoc, setDoc, addDoc } from "firebase/firestore";

interface Outil {
  _id: string;
  title: string;
  description?: string;
  configurations?: any; // Remplacez par un type plus spécifique si nécessaire (ex: object pour configs)
  createdAt: any;
  updatedAt: any;
}

// ✅ Récupérer tous les outils
export const fetchOutils = async () => {
  const outilsCol = collection(db, "outils"); // Nom de la collection pour les outils
  const snapshot = await getDocs(outilsCol);
  const data = snapshot.docs.map(doc => ({ _id: doc.id, ...doc.data() }));
  return data;
};

// ✅ Récupérer un outil par ID
export const fetchOutil = async (id: string): Promise<Outil> => {
  try {
    const docRef = doc(db, 'outils', id);
    const docSnap = await getDoc(docRef);
    if (!docSnap.exists()) {
      throw new Error('Outil non trouvé');
    }
    return {
      _id: docSnap.id,
      ...docSnap.data()
    } as unknown as Outil;
  } catch (error) {
    console.error('Erreur lors du fetch de l\'outil:', error);
    throw error;
  }
};

// ✅ Supprimer un outil par ID
export const deleteOutil = async (id: string) => {
  const docRef = doc(db, "outils", id);
  await deleteDoc(docRef);
};

// ✅ Mettre à jour un outil par ID
export const updateOutil = async (id: string, title: string, description?: string, configurations?: any) => {
  try {
    const docRef = doc(db, 'outils', id);
    await setDoc(docRef, {
      title,
      description,
      configurations,
      updatedAt: new Date()
    }, { merge: true }); // Merge pour ne pas écraser les champs existants comme createdAt
  } catch (error) {
    console.error('Erreur lors de la mise à jour de l\'outil:', error);
    throw error;
  }
};

// ✅ Créer un nouvel outil
export const createOutil = async (title: string, description?: string, configurations?: any) => {
  try {
    const outilData = {
      title,
      description,
      configurations,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    const docRef = await addDoc(collection(db, 'outils'), outilData);
    return { success: true, id: docRef.id };
  } catch (error) {
    console.error('Erreur lors de la création de l\'outil:', error);
    throw error;
  }
};