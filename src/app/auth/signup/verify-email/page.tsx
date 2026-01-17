'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import Image from 'next/image';
import Link from 'next/link';
import { auth } from '@/infrastructure/firebase/config';
import { sendEmailVerification, onAuthStateChanged } from 'firebase/auth';
import { useRouter } from 'next/navigation';
import { useAlert } from '@/presentation/components/AlertProvider';

export default function VerifyEmailPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [resendLoading, setResendLoading] = useState(false);
  const router = useRouter();
  const { showAlert } = useAlert();
useEffect(() => {
  const unsubscribe = onAuthStateChanged(auth, (user) => {
    if (!user) {
      router.push('/auth/login');
      return;
    }
    // Pas d'interval ici
    if (user.emailVerified) {
      router.push('/auth/signup/complete-profile');
    } else {
      setLoading(false);
    }
  });

  return unsubscribe;
}, []);

useEffect(() => {
  const interval = setInterval(async () => {
    const user = auth.currentUser;
    if (user) {
      await user.reload();
      if (user.emailVerified) {
        clearInterval(interval);
        router.push('/auth/signup/complete-profile');
      }
    }
  }, 3000);

  return () => clearInterval(interval);
}, []);

  const handleResendEmail = async () => {
    setResendLoading(true);
    setError(null);
    try {
      if (auth.currentUser) {
        await sendEmailVerification(auth.currentUser);
        showAlert('Email de vérification renvoyé.', 'success');
      } else {
        setError('Aucun utilisateur connecté.');
        showAlert('Erreur lors du renvoi.', 'error');
      }
    } catch (err: any) {
      console.error('[VerifyEmailPage] Erreur:', err);
      setError(err.message || 'Erreur lors du renvoi de l’email.');
      showAlert(err.message || 'Erreur lors du renvoi.', 'error');
    } finally {
      setResendLoading(false);
    }
  };

  return (
    <section className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center py-12">
      <motion.div
        initial={{ opacity: 0, y: 50 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="bg-white/90 backdrop-blur-md rounded-lg shadow-xl p-8 w-full max-w-md"
      >
        <div className="flex justify-center mb-6">
          <Image src="/logo.png" alt="Jobstagesetudiant" width={200} height={100} className="object-contain" />
        </div>

        <h2 className="text-2xl font-bold text-center text-gray-800 mb-6">
          Vérifiez votre adresse email
        </h2>

        <p className="text-gray-600 text-center mb-4">
          Un email de vérification a été envoyé à votre adresse. Cliquez sur le lien dans l’email pour vérifier votre compte.
        </p>

        {error && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
            className="text-red-500 text-sm text-center mb-4"
          >
            {error}
          </motion.p>
        )}

        {loading ? (
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
            className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full mx-auto mb-4"
          />
        ) : (
          <motion.button
            onClick={handleResendEmail}
            disabled={resendLoading}
            whileHover={{ scale: 1.05, boxShadow: '0 4px 12px rgba(0, 0, 0, 0.2)' }}
            whileTap={{ scale: 0.95 }}
            className="w-full bg-blue-600 text-white py-2 rounded-md hover:bg-blue-700 disabled:bg-blue-400"
          >
            {resendLoading ? 'Envoi...' : 'Renvoyer l’email de vérification'}
          </motion.button>
        )}

        <p className="mt-4 text-center text-sm text-gray-600">
          Déjà vérifié ?{' '}
          <Link href="/auth/signup/complete-profile" className="text-blue-500 hover:underline">
            Continuer
          </Link>
        </p>
      </motion.div>
    </section>
  );
}