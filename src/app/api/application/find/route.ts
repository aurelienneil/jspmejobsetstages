// app/api/applications/job/route.ts (Next.js 13+ avec app router)
import { NextResponse } from "next/server";
import { db } from "@/infrastructure/firebase/admin";
import { getServerSession } from "next-auth";
import { ApplicationStatus } from "@/domain/entities/Application";

export async function POST(req: Request) {
  try {
    const session = await getServerSession();
    if (!session?.user) {
      return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
    }

    const { jobId } = await req.json();
    if (!jobId) {
      return NextResponse.json({ error: "Job ID manquant" }, { status: 400 });
    }

    // Récupérer les candidatures pour ce job
    const applicationsSnap = await db
      .collection("applications")
      .where("jobId", "==", jobId)
      .get();

    const applications = [];
    for (const docSnap of applicationsSnap.docs) {
      const appData = docSnap.data();
      applications.push({
        id: docSnap.id,
        ...appData,
        appliedAt: appData.appliedAt.toDate?.() || appData.appliedAt,
      });
    }

    return NextResponse.json({ applications }, { status: 200 });
  } catch (err: any) {
    console.error("Erreur API récupération candidatures:", err);
    return NextResponse.json({ error: "Erreur interne" }, { status: 500 });
  }
}
