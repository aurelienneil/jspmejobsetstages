import { Timestamp } from 'firebase/firestore';
import { Application } from './Application';
import { Role, CandidateType, PrivacyLevel } from './User' ; // Ajuste le chemin si besoin

export enum JobType {
  FULL_TIME = 'full-time',
  PART_TIME = 'part-time',
  INTERN = 'intern',
  SEASONAL = 'seasonal',
  VOLUNTEER = 'volunteer',
  CDI = 'cdi',
  CDD = 'cdd',
  INTERIM = 'interim',
  REMOTE = 'remote',
  FREELANCE = 'freelance',
  CONTRACT = 'contract',
  INTERNSHIP = "INTERNSHIP"
}

export enum JobStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  EXPIRED = 'expired',
  DRAFT = 'draft',
  ARCHIVED = 'archived',
  SUSPENDED = 'suspended'
}

export enum SalaryType {
  HOURLY = 'hourly',
  MONTHLY = 'monthly',
  FIXED = 'fixed',
  NONE = 'none',
  NEGOTIABLE = 'negotiable',
  YEARLY = "YEARLY",
  WEEKLY = "WEEKLY",
  DAILY = "DAILY"
}

export enum JobVisibility {
  PUBLIC = PrivacyLevel.PUBLIC,
  CONNECTIONS_ONLY = PrivacyLevel.CONNECTIONS_ONLY,
  PRIVATE = PrivacyLevel.PRIVATE
}

export interface Media {
  url: string;
  type: 'image' | 'video' | 'document';
  description?: string;
}

export interface SocialMetrics {
  likes?: number;
  comments?: number;
  shares?: number;
  bookmarks?: number;
}

export interface RecruiterContact {
  email?: string;
  phone?: string;
}
export type WeekDay = 
  | 'Monday'
  | 'Tuesday'
  | 'Wednesday'
  | 'Thursday'
  | 'Friday'
  | 'Saturday'
  | 'Sunday';
export interface Job {
  applications: Application[];
  id: string;
  title: string |null;                 // Titre du job
  description: string |null;           // Description complète
  responsibilities?: string[] |null;   // Tâches principales
  requirements?: string[] |null;       // Compétences requises
  skills?: string[] |null;             // Pour recherche / filtrage
  jobType: JobType;
  status: JobStatus;
  salary?: number | null;
  salaryType: SalaryType;
  location?: {
    city?: string;
    country?: string;
    neighborhood?: string;
    remote?: boolean;
  };
  duration?: string |null;             // Ex: "3 mois"
  hoursPerWeek?: number |null;         // Nombre d'heures par semaine
  applicationDeadline?: any;
  recruiterId: string;
  recruiterRole?: Role;
  candidateTypeTarget?: CandidateType[];
  companyId?: string;
  createdAt: any;
  updatedAt: any;
  postedAt: any;
  visibility?: JobVisibility;
  tags?: string[];
  media?: Media[];
  socialMetrics?: SocialMetrics;
  featured?: boolean;
  isRemote?: boolean;
  employmentBenefits?: string[];
  externalLink?: string;
  
  /** Champs supplémentaires pour formulaire */
  positionsAvailable?: number |null;       // Nombre de postes à pourvoir
  minAge?: number |null;                   // Âge minimum
  maxAge?: number |null;                   // Âge maximum
  educationLevel?: string |null;           // Niveau d'études demandé
  permitBRequired?: boolean |null;         // Permis B nécessaire
  bafaRequired?: boolean |null;            // BAFA nécessaire
  experienceRequired?: string |null;       // Ex: "1 an expérience en vente"
  missionType?: string |null;              // Type de mission: commerce, vente, etc.
  availableDays?: WeekDay[] |null;   // Exemple : ['Monday', 'Wednesday', 'Friday']
  customFields?: Record<string, any> |null; // Flexibilité future
  isSponsored?: boolean;
  searchKeywords?: string[];
  adminNotes?: string;
  isFlagged?: boolean;
  recruiterContact?: RecruiterContact;
  showRecruiterContact?: boolean;
  actionsLog?: {
    action: string;
    adminId: string;
    timestamp: Date;
    reason?: string;
  }[];
}


