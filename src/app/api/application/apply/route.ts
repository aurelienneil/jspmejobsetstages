import { NextResponse } from "next/server";
import { db } from "@/infrastructure/firebase/admin";
import { ApplicationStatus } from "@/domain/entities/Application";

export async function POST(req: Request) {
  try {
    const { jobId, candidateId } = await req.json();

    if (!jobId || !candidateId) {
      return NextResponse.json({ error: "Missing jobId or candidateId" }, { status: 400 });
    }

    const existingSnap = await db
      .collection("applications")
      .where("jobId", "==", jobId)
      .where("candidateId", "==", candidateId)
      .get();

    if (!existingSnap.empty) {
      return NextResponse.json({ error: "Vous avez déjà postulé" }, { status: 400 });
    }

    const newApp = {
      jobId,
      candidateId,
      status: ApplicationStatus.PENDING,
      appliedAt: new Date(),
    };

    const docRef = await db.collection("applications").add(newApp);

    return NextResponse.json({ id: docRef.id, ...newApp });
  } catch (err) {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
