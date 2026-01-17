import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getAuth } from 'firebase/auth';
import { initializeApp } from 'firebase/app';
import { firebaseConfig } from '@/infrastructure/firebase/config';
import { NOTIFICATIONS } from '@/domain/constants/notifications';

// Initialiser Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  console.log(`[Middleware] Requête pour: ${pathname}`);

  // Trouver la notification correspondante
  const notificationConfig = NOTIFICATIONS.find((config) => {
    if (config.route.includes(':path*')) {
      const baseRoute = config.route.replace('/:path*', '');
      return pathname.startsWith(baseRoute);
    }
    return pathname === config.route;
  });

  if (notificationConfig) {
    console.log(`[Middleware] Notification trouvée: ${notificationConfig.type} pour ${notificationConfig.route}`);

    // Vérification de l'utilisateur (simulé car auth.currentUser peut être null côté serveur)
    const user = auth.currentUser; // Peut être null en middleware serveur
    // Alternative : Vérifier via cookie de session (exemple)
    const sessionCookie = request.cookies.get('session')?.value;
    const isAuthenticated = !!sessionCookie; // Remplacer par vérification réelle si nécessaire
    console.log(`[Middleware] Utilisateur connecté: ${isAuthenticated}`);

    if (!isAuthenticated && notificationConfig.type !== 'info') {
      console.log(`[Middleware] Non connecté, redirection vers /auth/login`);
      const loginUrl = new URL('/auth/login', request.url);
      loginUrl.searchParams.set('redirect', pathname);
      return NextResponse.redirect(loginUrl);
    }

    // Mock : Vérification du profil (à remplacer par Firestore)
    const isProfileVerified = false; // Simuler profil non vérifié
    // Exemple Firestore (commenté) :
    // const userDoc = await getDoc(doc(db, 'users', user.uid));
    // const isProfileVerified = userDoc.exists() && userDoc.data().verified;
    console.log(`[Middleware] Profil vérifié: ${isProfileVerified}`);

    if (!isProfileVerified && notificationConfig.type !== 'info') {
      console.log(`[Middleware] Profil non vérifié, redirection vers /protected-resource`);
      const dialogUrl = new URL('/protected-resource', request.url);
      dialogUrl.searchParams.set('redirect', pathname);
      dialogUrl.searchParams.set('type', notificationConfig.type);
      dialogUrl.searchParams.set('title', notificationConfig.title || 'Notification');
      dialogUrl.searchParams.set('message', notificationConfig.message);
      return NextResponse.redirect(dialogUrl);
    }
  } else {
    console.log(`[Middleware] Aucune notification pour ${pathname}`);
  }

  console.log(`[Middleware] Accès autorisé à ${pathname}`);
  return NextResponse.next();
}

export const config = {
  matcher: ['/apply/:path*', '/jobs', '/dashboard/candidate', '/profile/edit'],
};