import { Job } from "./Job";

/* ================== ENUMS ================== */
export enum Role {
  RECRUITER = "recruiter",
  CANDIDATE = "candidate",
  ADMIN = "admin",
}

export enum CandidateType {
  STUDENT = "student",
  UNEMPLOYED = "unemployed",
  WORKER = "worker",
  FREELANCER = "freelancer",
}

export enum Gender {
  MALE = "male",
  FEMALE = "female",
  NON_BINARY = "non-binary",
  PREFER_NOT_TO_SAY = "prefer-not-to-say",
}

export enum MaritalStatus {
  SINGLE = "single",
  MARRIED = "married",
  DIVORCED = "divorced",
  WIDOWED = "widowed",
  PREFER_NOT_TO_SAY = "prefer-not-to-say",
}

export enum EducationLevel {
  // 🎓 ENSEIGNEMENT SECONDAIRE
  COLLEGE = "college", // Collège / Junior High School
  LYCEE_GENERAL = "lycee_general", // Lycée général
  LYCEE_TECHNIQUE = "lycee_technique", // Lycée technique / Technical High School
  SECONDAIRE_PROFESSIONNEL = "secondaire_professionnel", // Formation professionnelle secondaire

  // 🎓 DIPLÔMES DE FIN D’ÉTUDES SECONDAIRES
  BREVET = "brevet", // Diplôme National du Brevet / Junior Certificate
  BACCALAUREAT = "baccalaureat", // Baccalauréat / High School Diploma
  GED = "ged", // Equivalent du diplôme secondaire (USA, Canada, etc.)

  // 🎓 FORMATIONS TECHNIQUES ET PROFESSIONNELLES
  CAP = "cap", // Certificat d’Aptitude Professionnelle
  BEP = "bep", // Brevet d’Études Professionnelles
  BTS = "bts", // Brevet de Technicien Supérieur
  DUT = "dut", // Diplôme Universitaire de Technologie
  FORMATION_TECHNIQUE = "formation_technique", // Technical / Vocational Training
  CERTIFICATION_PROFESSIONNELLE = "certification_professionnelle", // Professional Certificate
  DIPLOME_PROFESSIONNEL = "diplome_professionnel", // Professional Diploma

  // 🎓 ENSEIGNEMENT SUPÉRIEUR - PREMIER CYCLE
  LICENCE = "licence", // Licence / Bachelor
  BACHELOR = "bachelor", // Bachelor’s Degree
  ASSOCIATE_DEGREE = "associate_degree", // Diplôme de deux ans (USA/Canada)
  DIPLOME_UNIVERSITAIRE = "diplome_universitaire", // Diplôme universitaire court (DU)

  // 🎓 ENSEIGNEMENT SUPÉRIEUR - DEUXIÈME CYCLE
  MAITRISE = "maitrise", // Maîtrise / Master 1
  MASTER = "master", // Master / Master 2
  MBA = "mba", // Master of Business Administration
  MSC = "msc", // Master of Science
  MENG = "meng", // Master of Engineering
  LLM = "llm", // Master of Laws

  // 🎓 ENSEIGNEMENT SUPÉRIEUR - TROISIÈME CYCLE
  DOCTORAT = "doctorat", // Doctorat / PhD
  PHD = "phd", // Doctor of Philosophy
  POST_DOCTORAT = "post_doctorat", // Post-doctorat

  // 🎓 FORMATIONS COMPLÉMENTAIRES
  DIPLOME_CERTIFICAT = "diplome_certificat", // Diplôme ou certificat spécifique
  FORMATION_CONTINUE = "formation_continue", // Formation continue / Continuing Education
  FORMATION_COURTE = "formation_courte", // Cours ou formation courte
  COURS_EN_LIGNE = "cours_en_ligne", // MOOC / Online Course
  CERTIFICATION_INTERNATIONALE = "certification_internationale", // Ex: PMP, TOEFL, CCNA, etc.

  // 🎓 ENSEIGNEMENT RELIGIEUX OU SPÉCIALISÉ
  ETUDES_RELIGIEUSES = "etudes_religieuses", // Études théologiques / Religious Studies
  ETUDES_ARTISTIQUES = "etudes_artistiques", // École d’art, musique, design, cinéma, etc.
  ETUDES_MILITAIRES = "etudes_militaires", // Formations militaires
  ECOLE_POLYTECHNIQUE = "ecole_polytechnique", // Grandes écoles d’ingénieurs / Polytechnics

  // 🎓 AUTRES FORMATIONS
  FORMATION_ENTREPRISE = "formation_entreprise", // Formation en entreprise / Corporate Training
  APPRENTISSAGE = "apprentissage", // Apprentissage en alternance
  AUTODIDACTE = "autodidacte", // Apprentissage autodidacte
  AUTRE = "autre", // Autre type de formation
}


export enum PrivacyLevel {
  PUBLIC = "public",
  CONNECTIONS_ONLY = "connections_only",
  PRIVATE = "private",
}

export enum NotificationPreference {
  EMAIL = "email",
  PUSH = "push",
  IN_APP = "in_app",
}

export interface PrivacySettings {
  profileVisibility: PrivacyLevel;
  messaging: PrivacyLevel;
  searchVisibility: {
    pseudo: PrivacyLevel;
    email: PrivacyLevel;
    phone: PrivacyLevel;
  };
}

export enum GroupType {
  PROFESSIONAL = "professional",
  LEISURE = "leisure",
  NETWORKING = "networking",
  EDUCATION = "education",
}

export enum GroupRole {
  MEMBER = "member",
  ADMIN = "admin",
  OWNER = "owner",
}

export enum InvitationStatus {
  PENDING = "pending",
  ACCEPTED = "accepted",
  REJECTED = "rejected",
}

export enum AdminLevel {
  MODERATOR = 0, // modération basique
  SUPER_ADMIN = 1, // accès total
}

/* ================== SUB-ENTITIES ================== */
export interface SocialLinks {
  linkedin?: string;
  github?: string;
  twitter?: string;
  facebook?: string;
  instagram?: string;
  youtube?: string;
  portfolio?: string;
}

export interface Experience {
  id:any;
  title: string;
  company: string;
  startDate: Date;
  endDate?: Date;
  description: string;
  location?: string;
  achievements?: string[];
}

export interface Education {
  id:any;
  level: EducationLevel; // Ajout
  degree: string;
  institution: string;
  fieldOfStudy: string;
  startDate: Date;
  endDate?: Date;
  grade?: string; // Ex. Mention ou note
}

export interface Certification {
  name: string;
  authority: string;
  date: Date;
  expirationDate?: Date;
  credentialUrl?: string;
}

export interface Connection {
  userId: string;
  connectedAt: Date;
  status: "pending" | "accepted" | "rejected";
}

export interface Endorsement {
  skill: string;
  endorserId: string;
  endorsedAt: Date;
}

export interface Recommendation {
  recommenderId: string;
  content: string;
  recommendedAt: Date;
}

export interface ActivityLog {
  action: string;
  targetId?: string;
  metadata?: Record<string, any>;
  timestamp: Date;
}

export interface GroupMembership {
  groupId: string;
  role: GroupRole;
  joinedAt: Date;
  isBlocked: boolean;
}

export interface GroupInvitation {
  groupId: string;
  inviterId: string;
  inviteeId: string;
  status: InvitationStatus;
  invitedAt: Date;
}

export interface Group {
  id: string;
  name: string;
  description: string;
  type: GroupType;
  ownerId: string;
  admins: string[];
  members: string[];
  blockedUsers: string[];
  createdAt: Date;
  updatedAt: Date;
  privacyLevel: PrivacyLevel;
  maxMembers?: number;
  invitations?: GroupInvitation[];
}

export interface Message {
  id: string;
  senderId: string;
  text: string;
  timestamp: Date;
  isRead: boolean;
  fileUrl?: string;
}

export interface Conversation {
  id: string;
  participants: string[];
  lastMessageAt: Date;
  isBlocked: boolean;
  relatedJob?: Job;
  messages: Message[];
}

/* ================== MAIN ENTITY ================== */
export interface User {
  id: string; // Firebase UID
  email: string;
  passwordHash?: string;
  outilsUtilises?:any;
  /* Profil personnel */
  firstName?: string;
  lastName?: string;
  pseudo?: string;
  bio?: string;
  profilePictureUrl?: string;
  coverPhotoUrl?: string;
  gender?: Gender;
  maritalStatus?: MaritalStatus;
  birthDate?: Date;
  nationality?: string;
  phone?: string;
  phoneCountry?: string;
  address?: string;
  city?: string;
  neighborhood?: string;
  postalCode?: string;
  country?: string;
  website?: string;
  languages?: string[];
  interests?: string[];

  /* Rôles et statut */
  role: Role;
  candidateType?: CandidateType;
  isCompany?: boolean;
  companyId?: string;
  verified: boolean;
  isActive: boolean;

  /* Expérience et compétences */
  education?: Education[];
  experience?: Experience[];
  certifications?: Certification[];
  skills?: string[];
  availability?: string;
  cvUrl?: string;

  /* Relations & Réseau */
  connections?: Connection[];
  followers?: string[];
  following?: string[];
  endorsements?: Endorsement[];
  recommendations?: Recommendation[];

  /* Groupes */
  groupsJoined?: GroupMembership[];
  groupsCreated?: string[];
  blockedGroups?: string[];
  groupInvitationsSent?: GroupInvitation[];
  groupInvitationsReceived?: GroupInvitation[];

  /* Conversations */
  conversations?: Conversation[];
  blockedUsers?: string[];

  /* Paramètres */
  privacySettings?: PrivacySettings;
  notificationPreferences?: NotificationPreference[];
  subscriptionStatus?: {
    isPremium: boolean;
    subscriptionEndDate?: Date;
    plan?: string;
  };

  /* Analytics & Activité */
  profileCompleteness?: number;
  activityLogs?: ActivityLog[];
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;

  /* Réseaux sociaux */
  socialLinks?: SocialLinks;

  /* Admin */
  adminLevel?: AdminLevel;

  /* Recruteur */
  industry?: string;
  companyDescription?: string;
}

/* ================== Minimal User Info ================== */
export interface MinimalUserInfo {
  id: string; // Firebase UID
  email: string;

  /* Infos personnelles de base */
  firstName?: string;
  lastName?: string;
  pseudo?: string;
  gender?: Gender;
  maritalStatus?: MaritalStatus;
  birthDate?: Date;

  /* Contact */
  phone?: string;
  city?: string;
  neighborhood?: string;
  postalCode?: string;
  country?: string;
  nationality?: string;

  /* Rôle */
  role: Role;
  candidateType?: CandidateType;
  isCompany?: boolean;

  /* Statut */
  verified: boolean;
  createdAt: Date;
  updatedAt: Date;
  isActive: boolean;
}