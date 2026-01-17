'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { NotificationType } from '@/domain/constants/notifications';

export default function ProtectedResourcePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectUrl = searchParams.get('redirect') || '/jobs';
  const type = (searchParams.get('type') as NotificationType) || 'info';
  const title = searchParams.get('title') || 'Notification';
  const message = searchParams.get('message') || 'Une action est requise.';
  console.log(`[ProtectedResource] Type: ${type}, Redirect: ${redirectUrl}, Title: ${title}, Message: ${message}`);

  const handleContinue = () => {
    console.log(`[ProtectedResource] Continuer vers ${redirectUrl}`);
    router.push(redirectUrl);
  };

  return (
    <section className="min-h-screen bg-gray-50 flex items-center justify-center">
      <AnimatePresence>
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="bg-white rounded-md p-6 max-w-md w-full mx-4 shadow-lg"
        >
          <h3 className="text-lg font-semibold text-gray-800 mb-4">{title}</h3>
          <p className="text-gray-600 mb-6">{message}</p>
          <div className="flex gap-4">
            {type !== 'info' && (
              <Link
                href="/profile/verify"
                className="flex-1 px-4 py-2 bg-blue-600 text-white text-center rounded-md hover:bg-blue-700"
              >
                Vérifier mon profil
              </Link>
            )}
            {(type === 'recommended' || type === 'info') && (
              <motion.button
                onClick={handleContinue}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className={`flex-1 px-4 py-2 ${
                  type === 'info' ? 'bg-blue-600 hover:bg-blue-700' : 'bg-green-600 hover:bg-green-700'
                } text-white text-center rounded-md`}
              >
                {type === 'info' ? 'OK' : 'Continuer sans vérifier'}
              </motion.button>
            )}
            {type !== 'info' && (
              <motion.button
                onClick={() => {
                  console.log(`[ProtectedResource] Annuler, retour vers ${redirectUrl}`);
                  router.push(redirectUrl);
                }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="flex-1 px-4 py-2 bg-gray-500 text-white text-center rounded-md hover:bg-gray-600"
              >
                Annuler
              </motion.button>
            )}
          </div>
        </motion.div>
      </AnimatePresence>
    </section>
  );
}