'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { doc, getDoc } from 'firebase/firestore';
import { FaBriefcase, FaComments, FaChartBar, FaCog, FaTimes, FaBars, FaHeadset, FaBell, FaUsers, FaIdBadge, FaExclamationCircle } from 'react-icons/fa';
import { User } from '@/domain/entities/User';
import { db } from '@/infrastructure/firebase/config';
import { translations } from './translation';

const t = translations.fr;

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [user, setUser] = useState<User | null>(null);
  const [isSideMenuOpen, setIsSideMenuOpen] = useState(false); // Collapsed by default on mobile
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch user data and verify role
  useEffect(() => {
    if (status === 'loading') return;

    const fetchUser = async () => {
      setLoading(true);
      setError(null);
      try {
        if (!session?.user) {
          router.push('/auth/login?redirect=/candidate/dashboard');
          return;
        }

        const userId = (session.user as any).id;
        const userDoc = await getDoc(doc(db, 'users', userId));
        if (!userDoc.exists()) {
          throw new Error(t.user_not_found || 'Utilisateur non trouvé');
        }

        const userData = userDoc.data() as User;
        if (userData.role !== 'candidate' && userData.role !== 'recruiter' && userData.role !== 'admin') {
          throw new Error(t.unauthorized || 'Accès non autorisé');
        }

        setUser({
          id: userId,
          role: userData.role,
          firstName: userData.firstName ?? '',
          lastName: userData.lastName ?? '',
          email: userData.email ?? session.user.email ?? '',
          image: userData.profilePictureUrl ?? session.user.image ?? 'https://via.placeholder.com/40',
        } as unknown as User);
      } catch (err: any) {
        console.error('[DashboardLayout] Erreur lors de la récupération du profil:', err);
        setError(err.message || t.job_load_error || 'Erreur lors du chargement du profil');
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, [session, status, router]);

  // Navigation items for candidates or recruiters
  const navItems = user?.role === 'candidate' ? [
    { name: t.nav_applications || 'Mes candidatures', href: '/candidate/dashboard', icon: FaBriefcase },
    { name: t.nav_interactions || 'Mes interactions', icon: FaComments, href: '/candidate/dashboard/interactions' },
    { name: t.nav_employment_profile || 'Mon profil d’emploi', icon: FaIdBadge, href: '/candidate/dashboard/employmentprofile' },
    { name: t.nav_support || 'Support', icon: FaHeadset, href: '/candidate/dashboard/support' },
    { name: t.nav_notifications || 'Notifications', icon: FaBell, href: '/candidate/dashboard/notifications' },
    { name: t.nav_groups || 'Mes groupes', icon: FaUsers, href: '/candidate/dashboard/groups' },
    { name: t.nav_settings || 'Paramètres', icon: FaCog, href: '/candidate/dashboard/settings' },
  ] : user?.role === 'recruiter' ? [
    { name: t.nav_jobs || 'Mes offres', href: '/recruiter/dashboard', icon: FaBriefcase },
    { name: t.nav_create_job || 'Créer une offre', icon: FaBriefcase, href: '/recruiter/create-job' },
    { name: t.nav_notifications || 'Notifications', icon: FaBell, href: '/recruiter/dashboard/notifications' },
    { name: t.nav_settings || 'Paramètres', icon: FaCog, href: '/recruiter/dashboard/settings' },
  ] : [
    { name: t.nav_admin_dashboard || 'Tableau de bord admin', href: '/admin/dashboard', icon: FaChartBar },
    { name: t.nav_settings || 'Paramètres', icon: FaCog, href: '/admin/dashboard/settings' },
  ];

  // Profile path based on role
  const profilePath = user?.role === 'candidate' ? '/candidate/profile' : user?.role === 'recruiter' ? '/recruiter/profile' : '/admin/profile';
  const userType = user?.role === 'candidate' ? t.user_candidate || 'Chercheur d\'emploi' : user?.role === 'recruiter' ? t.user_recruiter || 'Recruteur' : t.user_admin || 'Administrateur';

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  if (error || !user) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="bg-white rounded-lg shadow-sm p-6 max-w-md w-full mx-4 text-center border border-gray-200">
          <p className="text-red-600 mb-4 flex items-center justify-center gap-2">
            <FaExclamationCircle /> {error || t.job_load_error || 'Erreur inconnue'}
          </p>
          <Link
            href="/auth/login"
            className="inline-block px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors duration-200"
          >
            {t.nav_signin || 'Retour à la connexion'}
          </Link>
        </div>
      </div>
    );
  }
function limiterMots(texte: string, maxMots: number) {
  const mots = texte.split(" ");
  return mots.length > maxMots
    ? mots.slice(0, maxMots).join(" ") + "..."
    : texte;
}


  return (
    <div className="flex flex-col min-h-screen bg-white font-sans">
      {/* Main container with sidebar and content */}
      <div className="flex flex-1">
        {/* Sidebar */}
        <motion.aside
          initial={{ x: 0 }}
          animate={{ x: window.innerWidth >= 1024 ? 0 : (isSideMenuOpen ? 0 : -256) }}
          transition={{ duration: 0.3 }}
          className="fixed top-[64px] left-0 z-50 w-64 bg-blue-900 text-white shadow-lg h-[calc(100vh-64px)] lg:static lg:block lg:w-64 lg:h-auto"
        >
          <div className="flex items-center justify-between p-4 border-b border-blue-600">
            <Link
              href={profilePath}
              className="flex items-center gap-3 focus:outline-none"
              onClick={() => setIsSideMenuOpen(false)}
            >
              <img
                src={user.profilePictureUrl?user.profilePictureUrl:"/profils/defaut/profilman1.jpg"}
                alt={`${user.firstName} ${user.lastName}`}
                className="w-10 h-10 rounded-full object-cover border border-blue-600"
              />
              <div className="text-left">
                <p className="text-sm font-semibold text-white">{limiterMots(`${user.firstName} ${user.lastName}`,3)}</p>
                <p className="text-xs text-gray-200">{userType}</p>
              </div>
            </Link>
            <button
              onClick={() => setIsSideMenuOpen(false)}
              className="lg:hidden text-white hover:text-gray-200"
            >
              <FaTimes size={24} />
            </button>
          </div>
          <nav className="p-4">
            <ul className="space-y-2">
              {navItems.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="flex items-center gap-3 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 rounded-md transition-colors duration-200"
                    onClick={() => setIsSideMenuOpen(false)}
                  >
                    <item.icon className="w-6 h-6" />
                    {item.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </motion.aside>

        {/* Mobile overlay */}
        <AnimatePresence>
          {isSideMenuOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="fixed inset-0 bg-black z-40 lg:hidden"
              onClick={() => setIsSideMenuOpen(false)}
            />
          )}
        </AnimatePresence>

        {/* Main content */}
        <div className="flex-1 flex flex-col">
          {/* Mobile menu toggle button */}
          <div className="p-4 lg:hidden">
            <button
              onClick={() => setIsSideMenuOpen(true)}
              className="text-gray-600 hover:text-blue-600"
            >
              <FaBars size={24} />
            </button>
          </div>

          {/* Content */}
          <main className="flex-1  pt-0  lg:pl-4">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}