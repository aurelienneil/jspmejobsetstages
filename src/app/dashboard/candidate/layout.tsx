'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { auth, db } from '@/infrastructure/firebase/config';
import { doc, getDoc } from 'firebase/firestore';
import { FaBriefcase, FaComments, FaChartBar, FaCog, FaTimes, FaBars, FaHeadset, FaBell, FaUsers, FaIdBadge } from 'react-icons/fa';
import { User } from '@/domain/entities/User';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [isSideMenuOpen, setIsSideMenuOpen] = useState(false); // Plié par défaut sur mobile
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Vérification de l'utilisateur authentifié et du rôle 'candidate'
  useEffect(() => {
    const fetchUser = async () => {
      setLoading(true);
      try {
        if (!auth.currentUser) {
          router.push('/auth/login?redirect=/dashboard');
          return;
        }

        const userId = auth.currentUser.uid;
        const userDoc = await getDoc(doc(db, 'users', userId));
        if (!userDoc.exists()) {
          throw new Error('Utilisateur non trouvé');
        }

        const userData = userDoc.data() as User;
        if (userData.role !== 'candidate') {
          throw new Error('Accès réservé aux demandeurs d’emploi');
        }

        setUser({
          id: userId,
          role: userData.role,
          firstName: userData.firstName ?? '',
          lastName: userData.lastName ?? '',
          email: userData.email ?? auth.currentUser.email ?? '',
        } as User);
      } catch (err: any) {
        console.error('[DashboardLayout] Erreur lors de la récupération du profil:', err);
        setError(err.message || 'Erreur lors du chargement du profil');
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, [router]);

  // Menu de navigation pour les candidats, avec les nouvelles sections
  const navItems = [
    { name: 'Mes candidatures', href: '/dashboard/candidate', icon: FaBriefcase },
    { name: 'Mes interactions', icon: FaComments, href: '/dashboard/candidate/interactions' },
    { name: 'Mon profil d’emploi', icon: FaIdBadge, href: '/dashboard/candidate/stats' },
    { name: 'Support', icon: FaHeadset, href: '/dashboard/candidate/support' },
    { name: 'Notifications', icon: FaBell, href: '/dashboard/candidate/notifications' },
    { name: 'Mes groupes', icon: FaUsers, href: '/dashboard/candidate/groups' },
    { name: 'Paramètres', icon: FaCog, href: '/dashboard/candidate/settings' },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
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
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="bg-white rounded-lg shadow-lg p-6 max-w-md w-full mx-4 text-center border border-gray-200">
          <p className="text-red-600 mb-4">{error || 'Erreur inconnue'}</p>
          <Link
            href="/auth/login"
            className="inline-block px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors duration-200"
          >
            Retour à la connexion
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-white font-sans">
      {/* Conteneur principal avec sideMenu et contenu */}
      <div className="flex flex-1">
        {/* SideMenu */}
        <motion.aside
          initial={{ x: 0 }}
          animate={{ x: isSideMenuOpen ? 0 : -256 }}
          transition={{ duration: 0.3 }}
          className="fixed top-[64px] left-0 z-50 w-64 bg-blue-900 text-white shadow-lg h-[calc(100vh-64px)] lg:static lg:block lg:w-64 lg:h-auto"
        >
          <div className="flex items-center justify-between p-4 border-b border-blue-800">
            <h2 className="text-lg font-semibold">Tableau de bord</h2>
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

        {/* Overlay pour mobile */}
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

        {/* Contenu principal */}
        <div className="flex-1 flex flex-col">
          {/* Bouton pour ouvrir le sideMenu sur mobile */}
          <div className="p-4 lg:hidden">
            <button
              onClick={() => setIsSideMenuOpen(true)}
              className="text-gray-600 hover:text-blue-600"
            >
              <FaBars size={24} />
            </button>
          </div>

          {/* Contenu */}
          <main className="flex-1 p-2 pt-0 lg:p-4">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}