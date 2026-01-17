import { NextRequest, NextResponse } from "next/server";
import { db } from "@/infrastructure/firebase/admin";
import { getToken } from "next-auth/jwt";
import { translations as appTranslations } from "@/app/translations/applications";

const t = appTranslations.fr;

async function getSession(req: NextRequest) {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  if (!token || !token.uid) {
    throw new Error("Utilisateur non authentifié");
  }
  return token;
}

export async function GET(req: NextRequest) {
  try {
    const token = await getSession(req);
    const { uid: userId, role: userRole } = token as { uid: string; role: string };

    if (userRole !== "candidate") {
      return NextResponse.json({ error: t.only_candidates }, { status: 403 });
    }

    // Récupération de tous les jobs
    const jobsSnap = await db.collection("jobs").get();

    const applications: any[] = [];
    const jobs: any[] = [];

    for (const jobDoc of jobsSnap.docs) {
      const jobId = jobDoc.id;
      const jobData = jobDoc.data();

      // On ajoute ce job dans le cache local pour pouvoir le renvoyer si l’utilisateur a postulé
      let jobAlreadyAdded = false;

      // Récupération des candidatures de l’utilisateur pour ce job
      const applicationsSnap = await db
        .collection("jobs")
        .doc(jobId)
        .collection("applications")
        .where("candidateId", "==", userId)
        .get();

      if (!applicationsSnap.empty) {
        // Si l’utilisateur a au moins une candidature, on ajoute le job
        if (!jobAlreadyAdded) {
          jobs.push({
            id: jobId,
            title: jobData.title,
            companyId: jobData.companyId || null,
            ...jobData,
          });
          jobAlreadyAdded = true;
        }

        // On ajoute chaque candidature de cet utilisateur
        applicationsSnap.forEach((doc) => {
          const appData = doc.data();
          applications.push({
            id: doc.id,
            jobId,
            jobTitle: jobData.title,
            companyId: jobData.companyId || null,
            ...appData,
          });
        });
      }
    }

    return NextResponse.json({ applications, jobs }, { status: 200 });
  } catch (err: any) {
    console.error("[Applications API] Erreur:", err);
    return NextResponse.json({ error: t.server_error }, { status: 500 });
  }
}
