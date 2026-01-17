import { Application } from "@/domain/entities/Application";

interface SubmitApplicationParams {
  jobId: string;
  candidateId: string;
  coverLetter?: string;
  cvUrl?: string;
}

export async function submitApplication({
  jobId,
  candidateId,
  coverLetter,
  cvUrl,
}: SubmitApplicationParams): Promise<Application> {
  if (!jobId || !candidateId) {
    throw new Error("Job ID ou Candidate ID manquant");
  }

  const res = await fetch(`/api/jobs/${jobId}/apply`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      userId: candidateId,
      coverLetter: coverLetter || "Aucune lettre de motivation fournie",
      cvUrl: cvUrl || null,
    }),
  });

  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.error || "Impossible de postuler");
  }

  return data as Application;
}
