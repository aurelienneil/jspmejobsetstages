export type NotificationType = 'mandatory' | 'recommended' | 'info';

export interface NotificationConfig {
  route: string; // Route ou pattern (ex. : '/apply/:path*')
  type: NotificationType;
  message: string;
  title?: string; // Optionnel
}

export const NOTIFICATIONS: NotificationConfig[] = [
  {
    route: '/apply/:path*',
    type: 'mandatory',
    title: 'Profil non vérifié',
    message: 'Vous devez vérifier votre profil pour postuler à cette offre.',
  },
  {
    route: '/jobs/create',
    type: 'mandatory',
    title: 'Profil non vérifié',
    message: 'Vous devez vérifier votre profil pour publier une offre.',
  },
  {
    route: '/dashboard/candidate',
    type: 'recommended',
    title: 'Vérification recommandée',
    message: 'Nous recommandons de vérifier votre profil pour une meilleure visibilité auprès des recruteurs.',
  },
  {
    route: '/profile/edit',
    type: 'info',
    message: 'Vous allez recevoir un mail pour valider votre profil après avoir complété vos informations.',
  },
];