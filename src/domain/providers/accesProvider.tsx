'use client';

import { useSession } from "next-auth/react";
import { useRouter, usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "@/infrastructure/firebase/config";
import { needsWelcome } from "@/domain/utilities/needsWelcom";
import { MinimalUserInfo } from "@/domain/entities/User";
import { motion } from "framer-motion";

// Routes accessibles sans session
const PUBLIC_ROUTES = [
  "/",
  "/auth/login",
  "/auth/signup",
  "/jobs",
  "/terms",
  "/auth/reset-password",
  "/admin/location",
  "/public/profile/", // Ajout de la route pour les profils publics
  "/auth/signup/complete-profile"
];

export default function AccessProvider({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    async function checkAccess() {
      try {
        // 🚩 Cas 1 : NextAuth charge → on attend
        if (status === "loading") return;

        // 🚩 Cas 2 : Pas connecté → accès uniquement PUBLIC
        if (!session?.user) {
          const isPublicRoute = PUBLIC_ROUTES.some(
            (route) => pathname === route || pathname.startsWith(route)
          );
          if (!isPublicRoute) {
            router.push(`/auth/login?redirect=${encodeURIComponent(pathname)}`);
          }
          setChecking(false);
          return;
        }

        // 🚩 Cas 3 : Connecté → Vérifier email
        const authUser = auth.currentUser;
        if (authUser && !authUser.emailVerified) {
          if (pathname !== "/auth/signup/verify-email") {
            router.push("/auth/signup/verify-email");
          }
          setChecking(false);
          return;
        }

        // 🚩 Cas 4 : Email vérifié → vérifier si user existe en BDD
        const snap = await getDoc(doc(db, "users", (session.user as any).id));
        if (!snap.exists()) {
          router.push("/");
          setChecking(false);
          return;
        }

        const user = snap.data() as MinimalUserInfo;

        // 🚩 Cas 5 : Profil incomplet → forcer sur complete-profile
        if (!needsWelcome(user)) {
          if (pathname !== "/auth/signup/complete-profile") {
            router.push("/auth/signup/complete-profile");
          }
          setChecking(false);
          return;
        }

        // 🚩 Cas 6 : Tout est ok → accès normal
        setChecking(false);
      } catch (err) {
        console.error("Erreur AccessProvider:", err);
        setChecking(false);
      }
    }

    checkAccess();
  }, [session, status, pathname, router]);

  if (checking) {
    return (
      <section className="min-h-screen bg-gray-50 flex items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full"
        />
      </section>
    );
  }

  return <>{children}</>;
}