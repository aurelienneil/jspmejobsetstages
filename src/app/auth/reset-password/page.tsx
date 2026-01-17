'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import Image from 'next/image';
import Link from 'next/link';
import { sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '@/infrastructure/firebase/config';
import { useAlert } from '@/presentation/components/AlertProvider';

export default function ResetPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const { showAlert } = useAlert();

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      await sendPasswordResetEmail(auth, email);
      setSuccess(true);
      showAlert('Un email de réinitialisation a été envoyé. Vérifiez votre boîte de réception.', 'success');
    } catch (err: any) {
      console.error('[ResetPasswordPage] Erreur:', err);
      if (err.code === 'auth/user-not-found') {
        setError('Aucun compte associé à cet email.');
      } else if (err.code === 'auth/invalid-email') {
        setError('Adresse email invalide.');
      } else {
        setError('Une erreur est survenue lors de l’envoi de l’email.');
      }
      showAlert(error || 'Une erreur est survenue.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const formVariants = {
    enter: { opacity: 0, x: 20 },
    center: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: -20 },
  };

  return (
    <section className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center py-8 px-4 sm:px-6 lg:px-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="bg-white/90 backdrop-blur-md rounded-lg shadow-xl p-6 sm:p-8 w-full max-w-md sm:max-w-lg"
      >
        <div className="flex justify-center mb-6">
          <Image
            src="/logo.png"
            alt="Jobstagesetudiant"
            width={200}
            height={100}
            className="object-contain w-40 sm:w-48 md:w-56"
            priority
          />
        </div>

        <h2 className="text-xl sm:text-2xl font-bold text-center text-gray-800 mb-6">
          Réinitialiser votre mot de passe
        </h2>

        {success ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
            className="text-center"
          >
            <p className="text-sm sm:text-base text-gray-600 mb-4">
              Un email de réinitialisation a été envoyé à <strong>{email}</strong>. Vérifiez votre boîte de réception
              (et vos spams) pour suivre le lien de réinitialisation.
            </p>
            <motion.button
              onClick={() => setSuccess(false)}
              whileHover={{ scale: 1.05, boxShadow: '0 4px 12px rgba(0, 0, 0, 0.2)' }}
              whileTap={{ scale: 0.95 }}
              className="w-full bg-blue-600 text-white py-2 rounded-md hover:bg-blue-700 text-sm sm:text-base"
            >
              Envoyer un autre email
            </motion.button>
          </motion.div>
        ) : (
          <motion.form
            variants={formVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.3 }}
            onSubmit={handleResetPassword}
            className="space-y-4"
          >
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                Email
              </label>
              <input
                type="email"
                id="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 text-sm sm:text-base"
                required
              />
            </div>

            {error && (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.3 }}
                className="text-red-500 text-sm text-center"
              >
                {error}
              </motion.p>
            )}

            <motion.button
              type="submit"
              disabled={loading}
              whileHover={{ scale: 1.05, boxShadow: '0 4px 12px rgba(0, 0, 0, 0.2)' }}
              whileTap={{ scale: 0.95 }}
              className="w-full bg-blue-600 text-white py-2 rounded-md hover:bg-blue-700 disabled:bg-blue-400 text-sm sm:text-base"
            >
              {loading ? 'Envoi...' : 'Envoyer le lien de réinitialisation'}
            </motion.button>
          </motion.form>
        )}

        <p className="mt-4 text-center text-sm text-gray-600">
          Retour à la connexion ?{' '}
          <Link href="/auth/login" className="text-blue-500 hover:underline">
            Se connecter
          </Link>
        </p>
      </motion.div>
    </section>
  );
}