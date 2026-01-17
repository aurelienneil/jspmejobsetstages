// lib/auth/loginWithCustomUser.ts

import { signIn } from "next-auth/react";
import { doc, getDoc } from "firebase/firestore";
import { User } from "firebase/auth";
import { db } from "@/infrastructure/firebase/config";

export interface CustomUser {
  id: string;
  email?: string | null;
  name?: string | null;
  image?: string | null;
  role?: string;
}

// Ta fonction finale (celle que tu vas garder pour toujours)
export async function loginWithCustomUser(firebaseUser: User) {
  try {
    const uid = firebaseUser.uid;

    // Récupère les données Firestore
    const userDoc = await getDoc(doc(db, "users", uid));
    const data = userDoc.exists() ? userDoc.data() : {};
const result=await signIn("credentials", {
  redirect: false,
  id: firebaseUser.uid,
  email: firebaseUser.email,
  name: data.firstName?data.firstName:"",
  role: data.role,
  callbackUrl:"/"
});

    


    console.log(result)

    if (result?.error) {
      console.error("NextAuth a refusé :", result.error);
      return false;
    }

    return true;
  } catch (e) {
    console.error(e);
    return false;
  }
}
