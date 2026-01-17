'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaHome, FaSearch, FaUser, FaSignInAlt, FaSignOutAlt, FaBriefcase, FaBars, FaTimes } from 'react-icons/fa';
import { translations } from './navtranslation';
import Link from 'next/link';
import Image from 'next/image';
import { signoutfirebase } from '@/domain/utilities/firebasesignout';
const t = translations.fr;

export default function Navbar() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  const closeMobileMenu = () => {
    setIsMobileMenuOpen(false);
  };
  const handleLogout = async () => {
    await signOut({ callbackUrl: '/auth/login' });
    signoutfirebase()
  };
  const handleNavigation = (path: string) => {
    closeMobileMenu();
    router.push(path);
  };
  const handleLogin=()=>{
    router.push("/auth/login")
  }
  const navItems = [
    { label: t.nav_home || 'Accueil', path: '/', icon: <FaHome className="text-blue-600" /> },
    { label: t.nav_jobs || 'Offres', path: '/jobs', icon: <FaSearch className="text-blue-600" /> },
    ...(session && (session.user as any)?.role === 'recruiter'
      ? [{ label: t.nav_create_job || 'Créer une offre', path: '/recruiter/dashboard/create', icon: <FaBriefcase className="text-blue-600" /> }]
      : []),
    ...(session
      ? [{ label: t.nav_dashboard || 'Tableau de bord', path: `/${(session.user as any)?.role}/dashboard`, icon: <FaUser className="text-blue-600" /> }]
      : []),
  ];

  return (
    <nav className="bg-white shadow-sm fixed  w-full top-0 z-150 ">
      <div className="container mx-auto px-4 py-4 max-w-7xl">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center gap-2">
        <Link href="/" className="flex items-center">
          <Image src="/logo.png" alt="Logo" width={40} height={40} className="mr-2" />
          <span className="text-xl font-bold text-blue-600">Jobstagesetudiant</span>
        </Link> 
          </div>

          {/* Desktop Menu */}
          <div className="hidden lg:flex items-center gap-6">
            {navItems.map((item) => (
              <button
                key={item.path}
                onClick={() => handleNavigation(item.path)}
                className="flex items-center gap-2 text-gray-600 hover:text-blue-600 px-3 py-2 rounded-md hover:bg-blue-50 transition-colors"
              >
                {item.icon}
                <span className="text-sm font-medium">{item.label}</span>
              </button>
            ))}
            {status === 'authenticated' ? (
              <button
                onClick={() => {
                  handleLogout();
                  closeMobileMenu();
                }}
                className="flex items-center gap-2 text-gray-600 hover:text-blue-600 px-3 py-2 rounded-md hover:bg-blue-50 transition-colors"
              >
                <FaSignOutAlt className="text-blue-600" />
                <span className="text-sm font-medium">{t.nav_signout || 'Déconnexion'}</span>
              </button>
            ) : (
              <button
                onClick={() => {
                  handleLogin();
                  closeMobileMenu();
                }}
                className="flex items-center gap-2 text-white bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-md transition-colors"
              >
                <FaSignInAlt />
                <span className="text-sm font-medium">{t.nav_signin || 'Connexion'}</span>
              </button>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            className="lg:hidden text-gray-600 hover:text-blue-600 p-2"
            onClick={toggleMobileMenu}
            aria-label={isMobileMenuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
          >
            {isMobileMenuOpen ? <FaTimes className="text-2xl" /> : <FaBars className="text-2xl" />}
          </button>
        </div>

        {/* Mobile Menu */}
        <AnimatePresence>
          {isMobileMenuOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="lg:hidden bg-white border-t border-gray-200"
            >
              <div className="flex flex-col items-start gap-2 py-4">
                {navItems.map((item) => (
                  <button
                    key={item.path}
                    onClick={() => handleNavigation(item.path)}
                    className="flex items-center gap-2 w-full text-gray-600 hover:text-blue-600 px-4 py-2 rounded-md hover:bg-blue-50 transition-colors"
                  >
                    
                    {item.icon}
                    <span className="text-sm font-medium">{item.label}</span>
                  </button>
                ))}
                {status === 'authenticated' ? (
                  <button
                  id='boutondeconnexion'

                    onClick={() => {
                      handleLogout();
                      closeMobileMenu();
                    }}
                    className="flex items-center gap-2 w-full text-gray-600 hover:text-blue-600 px-4 py-2 rounded-md hover:bg-blue-50 transition-colors"
                  >
                    <FaSignOutAlt className="text-blue-600" />
                    <span className="text-sm font-medium">{t.nav_signout || 'Déconnexion'}</span>
                  </button>
                ) : (
                  <button
                  id='boutonconnexion'
                    onClick={() => {
                      handleLogin();
                      closeMobileMenu();
                    }}
                    className="flex items-center gap-2 w-full text-white bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-md transition-colors"
                  >
                    <FaSignInAlt />
                    <span className="text-sm font-medium">{t.nav_signin || 'Connexion'}</span>
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </nav>
  );
}