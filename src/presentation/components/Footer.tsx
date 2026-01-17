'use client';

import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import Image from 'next/image';
import Link from 'next/link';

export default function Footer() {
  const pathname = usePathname();

  // Masquer le footer sur les pages d’authentification
  const isAuthPage = pathname.startsWith('/auth/login') || pathname.startsWith('/auth/signup');
  if (isAuthPage) return null;

  // Animation pour les liens
  const linkVariants = {
    hover: {
      scale: 1.05,
      color: '#93C5FD',
      transition: { duration: 0.3, ease: 'easeOut' },
    },
  };

  return (
    <footer style={{width:"100%"}} className="bg-blue-900 text-white py-4  ">
      <div className="container mx-auto px-4">
        <div className="flex flex-col md:flex-row justify-between items-center gap-6">
          {/* Logo */}
          <div className="flex-shrink-0">
            <Link href="/">
              <Image
                src="/logo.png"
                alt="Jobstagesetudiant"
                width={150}
                height={50}
                className="object-contain"
              />
            </Link>
          </div>

          {/* Liens */}
          <div className="flex flex-col md:flex-row gap-4 md:gap-8">
            <motion.div
              variants={linkVariants as any}
              whileHover="hover"
              className="text-gray-200 hover:text-blue-300"
            >
              <Link href="/">Accueil</Link>
            </motion.div>
            <motion.div
              variants={linkVariants as any}
              whileHover="hover"
              className="text-gray-200 hover:text-blue-300"
            >
              <Link href="/jobs">Offres</Link>
            </motion.div>
            <motion.div
              variants={linkVariants as any}
              whileHover="hover"
              className="text-gray-200 hover:text-blue-300"
            >
              <Link href="/about">À propos</Link>
            </motion.div>
            <motion.div
              variants={linkVariants as any}
              whileHover="hover"
              className="text-gray-200 hover:text-blue-300"
            >
              <Link href="/contact">Contact</Link>
            </motion.div>
          </div>
        </div>

        {/* Informations supplémentaires */}
        <div className="mt-6 text-center text-sm text-gray-400">
          <p>© {new Date().getFullYear()} Jobstagesetudiant. Tous droits réservés.</p>
          <motion.div
            variants={linkVariants as any}
            whileHover="hover"
            className="inline-block mt-2"
          >
            <Link href="/terms" className="hover:text-blue-300">
              Conditions d’utilisation
            </Link>
          </motion.div>
        </div>
      </div>
    </footer>
  );
}