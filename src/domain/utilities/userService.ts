// services/userService.ts
import { auth, db } from "@/infrastructure/firebase/config";
import { doc, getDoc, updateDoc, arrayUnion, arrayRemove } from "firebase/firestore";
import { User } from "../entities/User";


export const fetchCurrentUser = async () => {
  const user = auth.currentUser;
  if (!user) return null;

  const ref = doc(db, "users", user.uid);
  const snap = await getDoc(ref);

  if (!snap.exists()) return null;

  return { id: user.uid, ...snap.data() } as User;
};

export const addToolToUser = async (toolId: string) => {
  const user = auth.currentUser;
  if (!user) throw new Error("Not authenticated");

  const ref = doc(db, "users", user.uid);

  await updateDoc(ref, {
    outilsUtilises: arrayUnion(toolId), // <-- nouvelle liste d'outils
    updatedAt: new Date()
  });
};
export const removeToolFromUser = async (toolId: string) => {
  const user = auth.currentUser;
  if (!user) throw new Error("Not authenticated");

  const ref = doc(db, "users", user.uid);

  await updateDoc(ref, {
    outilsUtilises: arrayRemove(toolId),
    updatedAt: new Date(),
  });
};
