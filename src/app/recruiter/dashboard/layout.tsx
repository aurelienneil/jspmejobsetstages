'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FaBriefcase,
  FaChartBar,
  FaComments,
  FaCog,
  FaTimes,
  FaBars,
} from 'react-icons/fa';
import { useSession } from 'next-auth/react';

export default function RecruiterLayout({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [isSideMenuOpen, setIsSideMenuOpen] = useState(false);

  // Redirige si pas connecté ou pas recruteur
  useEffect(() => {
    if (status === 'loading') return;

    if (status === 'unauthenticated') {
      router.push('/login'); // ou route de connexion spécifique
      return;
    }

    if ((session?.user as any)?.role !== 'recruiter') {
      router.push('/unauthorized'); // page d'accès refusé
      return;
    }
  }, [session, status, router]);

  const navItems = [
    { name: 'Mes annonces', href: '/recruiter/dashboard', icon: FaBriefcase },
    { name: "outils d'evalutation d'entrerise", href: '/recruiter/dashboard/outils', icon: FaChartBar },
    { name: 'Messages', href: '/recruiter/dashboard/messages', icon: FaComments },
    { name: 'Paramètres', href: '/recruiter/dashboard/settings', icon: FaCog },
  ];

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  // Fonction pour rendre la sidebar
  const renderSidebar = () => (
    <>
      <div className="flex items-center justify-between p-4 border-b border-blue-800">
        <h2 className="text-lg font-semibold">Recruteur</h2>
        <button
          onClick={() => setIsSideMenuOpen(false)}
          className="text-white hover:text-gray-200 lg:hidden"
        >
          <FaTimes size={24} />
        </button>
      </div>
      <nav className="p-4">
        <ul className="space-y-2">
          {navItems.map((item) => (
            <li key={item.href}>
              <button
                onClick={() => {
                  // Vérifier que l'utilisateur est recruteur
                  if ((session?.user as any)?.role === 'recruiter') {
                    router.push(item.href);
                  } else {
                    router.push('/unauthorized');
                  }
                  setIsSideMenuOpen(false);
                }}
                className="w-full text-left flex items-center gap-3 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 rounded-md transition-colors duration-200"
              >
                <item.icon className="w-6 h-6" />
                {item.name}
              </button>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );

  return (
    <div style={{width:"100%"}} className="flex flex-col min-h-screen bg-white font-sans w-130">
      <div className="flex flex-1">

        {/* Sidebar Desktop */}


        {/* Sidebar Mobile (avec animation) */}
        <AnimatePresence>
          {isSideMenuOpen && (
            <>
              <motion.aside
                initial={{ x: -256 }}
                animate={{ x: 0 }}
                exit={{ x: -256 }}
                transition={{ duration: 0.3 }}
                className="fixed top-0 left-0 z-50 w-64 bg-blue-900 text-white shadow-lg h-full"
              >
                {renderSidebar()}
              </motion.aside>

              {/* Overlay */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.5 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="fixed inset-0 bg-black z-40"
                onClick={() => setIsSideMenuOpen(false)}
              />
            </>
          )}
        </AnimatePresence>

        {/* Contenu principal */}
        <div className="flex-1 flex flex-col">
          {/* Bouton menu (toujours visible) */}
          <div className="p-4 border-b border-gray-200 bg-white shadow-sm">
            <button
              onClick={() => setIsSideMenuOpen(true)}
              className="text-gray-600 hover:text-blue-600"
            >
              <FaBars size={24} />
            </button>
          </div>

          <main style={{width:'100%'}} className="flex-1 p-10 lg:p-0">{children}</main>
        </div>
      </div>
    </div>
  );
}
