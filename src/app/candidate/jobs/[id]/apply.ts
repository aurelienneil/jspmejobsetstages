// utils/applyToJob.ts

/*import { ApplicationStatus } from "@/domain/entities/Application";
import { db } from "@/infrastructure/firebase/admin";

export async function applyToJob(jobId: string, candidateId: string) {
  if (!jobId || !candidateId) {
    throw new Error("Job ID ou Candidate ID manquant");
  }

  // Vérifier si la candidature existe déjà
  const existingSnap = await db
    .collection("applications")
    .where("jobId", "==", jobId)
    .where("candidateId", "==", candidateId)
    .get();

  if (!existingSnap.empty) {
    throw new Error("Vous avez déjà postulé à cette offre");
  }

  // Créer la candidature
  const newApp = {
    jobId,
    candidateId,
    status: ApplicationStatus.PENDING,
    appliedAt: new Date(),
  };

  const docRef = await db.collection("applications").add(newApp);

  return { id: docRef.id, ...newApp };
}
*/