import { NextRequest, NextResponse } from "next/server";
import { db } from "@/infrastructure/firebase/admin";
import { ApplicationStatus } from "@/domain/entities/Application";

export async function GET(req: NextRequest,  context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params; // IMPORTANT : await la Promise de Next.js
    const userId = id;
    if (!userId) {
      return NextResponse.json({ error: "User ID manquant" }, { status: 400 });
    }

    // Récupérer toutes les candidatures de tous les jobs
    const jobsSnap = await db.collection("jobs").get();
    const applications: any[] = [];

    for (const jobDoc of jobsSnap.docs) {
      const appsSnap = await jobDoc.ref
        .collection("applications")
        .where("candidateId", "==", userId)
        .get();

      appsSnap.forEach((doc) => {
        applications.push(doc.data());
      });
    }

    // Séparer en cours / résolues
    const enCours = applications.filter(
      (a) => a.status === ApplicationStatus.PENDING
    );
    const resolues = applications.filter(
      (a) => a.status === ApplicationStatus.ACCEPTED || a.status === ApplicationStatus.REJECTED
    );

    return NextResponse.json({ enCours, resolues });
  } catch (err: any) {
    console.error(err);
    return NextResponse.json(
      { error: err.message || "Erreur serveur" },
      { status: 500 }
    );
  }
}
