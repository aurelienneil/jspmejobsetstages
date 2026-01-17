import { auth } from "@/infrastructure/firebase/config";
import { signOut } from "firebase/auth";

export function signoutfirebase(
    
) {
    signOut(auth)
}