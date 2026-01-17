import { JobType } from '@/domain/entities/Job';

export const JOB_TYPES = [
  { value: JobType.FULL_TIME, label: 'Temps plein' },
  { value: JobType.PART_TIME, label: 'Temps partiel' },
  { value: JobType.INTERN, label: 'Stage' },
  { value: JobType.SEASONAL, label: 'Saisonnier' },
  { value: JobType.VOLUNTEER, label: 'Bénévolat' },
  { value: JobType.CDI, label: 'CDI' },
  { value: JobType.CDD, label: 'CDD' },
  { value: JobType.INTERIM, label: 'Intérim' },
] as const;

export const CITIES = [
  { value: 'Paris', label: 'Paris' },
  { value: 'Lyon', label: 'Lyon' },
  { value: 'Douala', label: 'Douala' },
  { value: 'Yaoundé', label: 'Yaoundé' },
  { value: 'Toulouse', label: 'Toulouse' },
  { value: 'Nice', label: 'Nice' },
] as const;

export const NEIGHBORHOODS = {
  Paris: [
    { value: 'Montmartre', label: 'Montmartre' },
    { value: 'Belleville', label: 'Belleville' },
    { value: 'Le Marais', label: 'Le Marais' },
    { value: 'Saint-Germain', label: 'Saint-Germain' },
  ],
  Douala: [
    { value: 'Logpom', label: 'Logpom' },
    { value: 'Deido', label: 'Deido' },
    { value: 'Akwa', label: 'Akwa' },
    { value: 'Saint-Germain', label: 'Saint-Germain' },
  ],
  Lyon: [
    { value: 'Vieux Lyon', label: 'Vieux Lyon' },
    { value: 'Part-Dieu', label: 'Part-Dieu' },
    { value: 'Croix-Rousse', label: 'Croix-Rousse' },
  ],
  Marseille: [
    { value: 'Vieux-Port', label: 'Vieux-Port' },
    { value: 'Le Panier', label: 'Le Panier' },
  ],
  Toulouse: [
    { value: 'Capitole', label: 'Capitole' },
    { value: 'Saint-Cyprien', label: 'Saint-Cyprien' },
  ],
  Nice: [
    { value: 'Vieux-Nice', label: 'Vieux-Nice' },
    { value: 'Promenade des Anglais', label: 'Promenade des Anglais' },
  ],
} as const;

export const SALARY_TYPES = [
  { value: 'all', label: 'Toutes' },
  { value: 'hourly', label: 'Horaire' },
  { value: 'monthly', label: 'Mensuelle' },
  { value: 'fixed', label: 'Fixe' },
  { value: 'none', label: 'Bénévolat' },
] as const;

export const DURATIONS = [
  { value: 'all', label: 'Toutes durées' },
  { value: 'short', label: 'Court terme (<3 mois)' },
  { value: 'medium', label: 'Moyen terme (3-6 mois)' },
  { value: 'long', label: 'Long terme (>6 mois)' },
] as const;

export const REMOTE_OPTIONS = [
  { value: 'all', label: 'Tous' },
  { value: 'remote', label: 'Télétravail' },
  { value: 'onsite', label: 'Sur site' },
] as const;

export const JOB_STATUSES = [
  { value: 'all', label: 'Tous les statuts' },
  { value: 'active', label: 'Actif' },
  { value: 'inactive', label: 'Inactif' },
  { value: 'expired', label: 'Expiré' },
] as const;