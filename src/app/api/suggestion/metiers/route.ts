import { NextRequest, NextResponse } from "next/server";
import { db } from "@/infrastructure/firebase/config";
import { collection, getDocs } from "firebase/firestore";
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

// ================= POST =================
export async function POST(req: NextRequest) {
  try {
    const token = await getSession(req);

    // Récupérer les scores de l'utilisateur depuis le body
    const body = await req.json();
    const scores = body.scores as Record<string, number>;
    if (!scores) {
      return NextResponse.json({ error: "Scores manquants" }, { status: 400 });
    }

    const jobsSnapshot = await getDocs(collection(db, "suggestion", "jobs"));
    const jobs: Job[] = jobsSnapshot.docs.map((doc) => doc.data() as Job);

    // Filtrer les jobs selon les scores
    const suggestedJobs = jobs.filter((job) =>
      Object.entries(job.requiredIntelligence).every(
        ([type, minScore]) => (scores[type] || 0) >= minScore
      )
    );

    return NextResponse.json({ jobs: suggestedJobs }, { status: 200 });
  } catch (err: unknown) {
    const error = err as Error;
    console.error("POST /api/suggestions/jobs", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
