import { NextRequest, NextResponse } from "next/server";
import { db } from "@/infrastructure/firebase/config";
import { collection, getDocs, doc, getDoc } from "firebase/firestore";
import { getToken } from "next-auth/jwt";

interface Job {
  title: string;
  requiredIntelligence: Record<string, number>;
}

// ================= Helper =================
async function getSession(req: NextRequest) {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  if (!token || !token.uid) throw new Error("Non authentifié");
  return token;
}

// ================= GET =================
export async function GET(req: NextRequest) {
  try {
    const token = await getSession(req);
    const userId = token.uid as string;

    // Récupérer les scores de l'utilisateur depuis Firestore
    const userDoc = await getDoc(doc(db, "users", userId));
    if (!userDoc.exists()) {
      return NextResponse.json({ error: "Utilisateur introuvable" }, { status: 404 });
    }

    const userData = userDoc.data();
    const scores = userData?.intelligenceScores as Record<string, number>;
    if (!scores) {
      return NextResponse.json({ error: "Scores utilisateur non définis" }, { status: 400 });
    }

    // Récupérer tous les métiers
    const jobsSnapshot = await getDocs(collection(db, "suggestion_metiers"));
    const jobs: Job[] = jobsSnapshot.docs.map((doc) => doc.data() as Job);

    // Filtrer selon scores de l'utilisateur
    const suggestedJobs = jobs.filter((job) =>
      Object.entries(job.requiredIntelligence).every(
        ([type, minScore]) => (scores[type] || 0) >= minScore
      )
    );

    return NextResponse.json({ jobs: suggestedJobs }, { status: 200 });
  } catch (err: unknown) {
    const error = err as Error;
    console.error("GET /api/suggestions/metiers/getsuggested", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
