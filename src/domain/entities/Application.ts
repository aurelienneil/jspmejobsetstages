export enum ApplicationStatus {
  PENDING = 'pending',
  REVIEWED = 'reviewed',
  ACCEPTED = 'accepted',
  REJECTED = 'rejected'
}

export interface Application {
  id: string;
  jobId: string;
  candidateId: string;  // User.id du candidat
  coverLetter?: string;  // Lettre de motivation
  cvUrl?: string;  // Si pas dans profil
  status: ApplicationStatus;
  appliedAt: Date;
  reviewedAt?: Date;
  notes?: string;  // Notes du recruteur/admin
}