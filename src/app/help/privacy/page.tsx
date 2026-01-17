'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion, scale } from 'framer-motion';
import { useSession } from 'next-auth/react';
import { FaLock, FaUser, FaEnvelope, FaSearch } from 'react-icons/fa';
import Link from 'next/link';

// Objet de traduction par défaut (français)
const translations = {
  title: 'Comprendre vos paramètres de confidentialité',
  intro:
    'Sur Jobstagesetudiant, vous pouvez contrôler qui voit vos informations et qui peut vous contacter. Cette page explique chaque paramètre de confidentialité et son impact sur votre expérience, que vous soyez étudiant à la recherche d’un job ou recruteur proposant des opportunités.',
  profile_visibility: {
    title: 'Visibilité de votre profil',
    description:
      'Ce paramètre détermine qui peut voir les détails de votre profil, comme votre nom, votre photo, ou votre description.',
    options: {
      public: 'Public : Tout le monde sur la plateforme peut voir votre profil, y compris les recruteurs et les étudiants.',
      connections_only:
        'Uniquement les connexions : Seuls les utilisateurs avec qui vous êtes connecté (par exemple, après un échange de messages ou une acceptation mutuelle) peuvent voir votre profil.',
      private: 'Privé : Personne ne peut voir les détails de votre profil, sauf vous.',
    },
    impact:
      'Si vous êtes étudiant, choisir "Public" peut aider les recruteurs à vous trouver plus facilement. Si vous êtes recruteur, "Uniquement les connexions" peut limiter l’accès à votre profil pour plus de confidentialité.',
  },
  messaging: {
    title: 'Qui peut vous envoyer des messages',
    description: 'Ce paramètre contrôle qui peut vous envoyer des messages sur la plateforme.',
    options: {
      everyone: 'Tout le monde : N’importe quel utilisateur (étudiant ou recruteur) peut vous envoyer un message.',
      connections_only: 'Uniquement les connexions : Seuls les utilisateurs avec qui vous êtes connecté peuvent vous contacter.',
      none: 'Personne : Vous ne recevrez aucun message, même de vos connexions.',
    },
    impact:
      'Si vous cherchez un job ou un stage, "Tout le monde" permet aux recruteurs de vous contacter facilement. Si vous préférez limiter les messages, choisissez "Uniquement les connexions" ou "Personne" pour plus de contrôle.',
  },
  search_visibility: {
    title: 'Visibilité dans la recherche',
    description:
      'Ces paramètres contrôlent si d’autres utilisateurs peuvent vous trouver en cherchant votre pseudo, votre adresse email ou votre numéro de téléphone.',
    options: {
      pseudo:
        'Pseudo : Choisissez si votre pseudo (par exemple, @votreNom) apparaît dans les résultats de recherche. "Public" permet à tous de vous trouver, tandis que "Privé" le masque.',
      email: 'Email : Décidez si votre adresse email peut être utilisée pour vous trouver. "Public" permet la recherche par email, "Privé" la désactive.',
      phone: 'Téléphone : Contrôlez si votre numéro de téléphone peut être utilisé pour vous trouver. "Public" permet la recherche par numéro, "Privé" la désactive.',
    },
    impact:
      'Rendre votre pseudo ou email "Public" peut faciliter les connexions avec des recruteurs ou étudiants. Choisir "Privé" pour le téléphone est recommandé si vous ne voulez pas être contacté via votre numéro.',
  },
  edit_settings: 'Modifier mes paramètres de confidentialité',
};

export default function PrivacyHelpPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  // Rediriger si l'utilisateur n'est pas connecté
  useEffect(() => {
    if (status === 'loading') return;
    if (!session) {
      router.push('/auth/login?redirect=/help/privacy');
    }
  }, [session, status, router]);

  if (status === 'loading') {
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

  if (!session) {
    return null; // Redirection gérée dans useEffect
  }

  return (
    <div className="min-h-screen bg-gray-100 font-sans py-6">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="bg-white rounded-xl shadow-md p-6 sm:p-8"
        >
          <h1 className="text-2xl font-bold text-blue-900 mb-6 flex items-center gap-2">
            <FaLock className="w-6 h-6" />
            {translations.title} <motion.img
            initial={{ scale: 0, y: -20 }}
            animate={{ scale: 1, y: 0 }}
            transition={{ duration: 1.5 }}
              src="/images/imagelogo.png"
              className=" h-20"
            />
          </h1>
          <p className="text-gray-600 mb-6">{translations.intro} </p>


          <div className="space-y-8">
            {/* Visibilité du profil */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.3 }}
              className="border-l-4 border-blue-600 pl-4"
            >
              <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2 mb-2">
                <FaUser className="w-5 h-5 text-blue-600" />
                {translations.profile_visibility.title}
              </h2>
              <p className="text-gray-600 mb-4">{translations.profile_visibility.description}</p>
              <ul className="list-disc pl-5 text-gray-600 space-y-2">
                <li>{translations.profile_visibility.options.public}</li>
                <li>{translations.profile_visibility.options.connections_only}</li>
                <li>{translations.profile_visibility.options.private}</li>
              </ul>
              <p className="text-gray-600 mt-4">
                <strong>Impact : </strong>
                {translations.profile_visibility.impact}
              </p>
            </motion.div>

            {/* Messagerie */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.4 }}
              className="border-l-4 border-blue-600 pl-4"
            >
              <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2 mb-2">
                <FaEnvelope className="w-5 h-5 text-blue-600" />
                {translations.messaging.title}
              </h2>
              <p className="text-gray-600 mb-4">{translations.messaging.description}</p>
              <ul className="list-disc pl-5 text-gray-600 space-y-2">
                <li>{translations.messaging.options.everyone}</li>
                <li>{translations.messaging.options.connections_only}</li>
                <li>{translations.messaging.options.none}</li>
              </ul>
              <p className="text-gray-600 mt-4">
                <strong>Impact : </strong>
                {translations.messaging.impact}
              </p>
            </motion.div>

            {/* Visibilité dans la recherche */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.5 }}
              className="border-l-4 border-blue-600 pl-4"
            >
              <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2 mb-2">
                <FaSearch className="w-5 h-5 text-blue-600" />
                {translations.search_visibility.title}
              </h2>
              <p className="text-gray-600 mb-4">{translations.search_visibility.description}</p>
              <ul className="list-disc pl-5 text-gray-600 space-y-2">
                <li>{translations.search_visibility.options.pseudo}</li>
                <li>{translations.search_visibility.options.email}</li>
                <li>{translations.search_visibility.options.phone}</li>
              </ul>
              <p className="text-gray-600 mt-4">
                <strong>Impact : </strong>
                {translations.search_visibility.impact}
              </p>
            </motion.div>
          </div>

          <div className="mt-8">
            <Link
              href="/dashboard/settings?tab=privacy"
              className="inline-flex items-center px-6 py-3 bg-blue-600 text-white rounded-full hover:bg-blue-700 transition-colors duration-200"
            >
              {translations.edit_settings}
            </Link>
          </div>
        </motion.div>
      </div>
    </div>
  );
}