'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { auth, db } from '@/infrastructure/firebase/config';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { FaCog, FaCreditCard, FaBell, FaUser, FaGlobe, FaLock } from 'react-icons/fa';
import { PrivacyLevel, User } from '@/domain/entities/User';
import Link from 'next/link';
import PaymentSettings from '@/app/dashboard/candidate/settings/components/PaiementsSettings';
import { InterfaceSettings } from './components/intefacesettings';
import { NotificationSettings } from './components/notificationsettings';
import { PrivacySettings } from './components/privacysettings';

interface Settings {
  theme: 'light' | 'dark';
  language: 'fr' | 'en';
  notifications: {
    email: boolean;
    push: boolean;
    messaging: 'everyone' | 'connections_only' | 'none';
  };
  privacySettings: {
    profileVisibility: PrivacyLevel;
    messaging: 'everyone' | 'connections_only' | 'none';
    searchVisibility: {
      pseudo: PrivacyLevel;
      email: PrivacyLevel;
      phone: PrivacyLevel;
    };
  };
}

export default function SettingsPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [settings, setSettings] = useState<Settings>({
    theme: 'light',
    language: 'fr',
    notifications: { email: true, push: true, messaging: 'everyone' },
    privacySettings: {
      profileVisibility: PrivacyLevel.PUBLIC,
      messaging: 'everyone',
      searchVisibility: { pseudo: PrivacyLevel.PUBLIC, email: PrivacyLevel.PRIVATE, phone: PrivacyLevel.PRIVATE },
    },
  });
  const [tab, setTab] = useState<'interface' | 'payment' | 'notifications' | 'privacy'>('interface');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Traductions
  const translations = {
    loading: 'Chargement des paramètres...',
    error: 'Erreur lors du chargement ou de la mise à jour des paramètres',
    success: 'Paramètres enregistrés avec succès',
    title: 'Paramètres',
  };

  // Charger les paramètres utilisateur
  useEffect(() => {
    const fetchUserAndSettings = async () => {
      setLoading(true);
      try {
        if (!auth.currentUser) {
          router.push('/auth/login?redirect=/dashboard/settings');
          return;
        }

        const userId = auth.currentUser.uid;
        const userDoc = await getDoc(doc(db, 'users', userId));
        if (!userDoc.exists()) {
          throw new Error('Utilisateur non trouvé');
        }

        const userData = userDoc.data() as User;
        setUser({
          id: userId,
          role: userData.role,
          firstName: userData.firstName ?? '',
          lastName: userData.lastName ?? '',
          email: userData.email ?? auth.currentUser.email ?? '',
          pseudo: userData.pseudo ?? '',
          connections: userData.connections ?? [],
        } as User);

        // Charger les paramètres depuis Firestore
        const settingsRef = doc(db, 'users', userId, 'settings', 'profile');
        const settingsDoc = await getDoc(settingsRef);
        if (settingsDoc.exists()) {
          const settingsData = settingsDoc.data();
          setSettings({
            theme: settingsData.theme ?? 'light',
            language: settingsData.language ?? 'fr',
            notifications: settingsData.notifications ?? { email: true, push: true, messaging: 'everyone' },
            privacySettings: settingsData.privacySettings ?? settings.privacySettings,
          });
        } else {
          // Créer le document avec les paramètres par défaut
          await setDoc(settingsRef, settings, { merge: true });
        }
      } catch (err: any) {
        console.error('[SettingsPage] Erreur lors du chargement:', err);
        setError(translations.error);
      } finally {
        setLoading(false);
      }
    };

    fetchUserAndSettings();
  }, [router]);

  // Mettre à jour les paramètres dans Firestore
  const updateSettings = async (newSettings: Partial<Settings>) => {
    try {
      const userId = auth.currentUser?.uid;
      if (!userId) return;

      const updatedSettings = { ...settings, ...newSettings };
      setSettings(updatedSettings);

      // Mettre à jour tous les paramètres dans un seul document
      const settingsRef = doc(db, 'users', userId, 'settings', 'profile');
      await setDoc(settingsRef, updatedSettings, { merge: true });

      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      console.error('[SettingsPage] Erreur lors de la mise à jour:', err);
      setError(translations.error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center pt-[64px]">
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
      <div className="min-h-screen bg-white flex items-center justify-center pt-[64px]">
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
    <div className="min-h-screen bg-white font-sans pt-[64px]">
      <div className="max-w-4xl mx-auto p-6 lg:p-8">
        <h2 className="text-lg font-semibold text-blue-900 mb-6 flex items-center gap-2">
          <FaCog className="w-6 h-6" />
          {translations.title}
        </h2>

        {/* Tabs */}
        <div className="mb-6 flex gap-2 border-b border-gray-200">
          <button
            onClick={() => setTab('interface')}
            className={`px-3 py-1 text-sm font-medium transition-colors duration-200 ${
              tab === 'interface' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-gray-600 hover:text-blue-600'
            }`}
          >
            Interface
          </button>
          <button
            onClick={() => setTab('payment')}
            className={`px-3 py-1 text-sm font-medium transition-colors duration-200 ${
              tab === 'payment' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-gray-600 hover:text-blue-600'
            }`}
          >
            Paiements
          </button>
          <button
            onClick={() => setTab('notifications')}
            className={`px-3 py-1 text-sm font-medium transition-colors duration-200 ${
              tab === 'notifications' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-gray-600 hover:text-blue-600'
            }`}
          >
            Notifications
          </button>
          <button
            onClick={() => setTab('privacy')}
            className={`px-3 py-1 text-sm font-medium transition-colors duration-200 ${
              tab === 'privacy' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-gray-600 hover:text-blue-600'
            }`}
          >
            Confidentialité
          </button>
        </div>

        {/* Message de succès */}
        {success && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-green-600 mb-4"
          >
            {translations.success}
          </motion.p>
        )}

        {/* Contenu des tabs */}
        <AnimatePresence mode="wait">
          {tab === 'interface' && (
            <motion.div
              key="interface"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              <InterfaceSettings settings={settings as any} updateSettings={updateSettings as any} />
            </motion.div>
          )}
          {tab === 'payment' && (
            <motion.div
              key="payment"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              <PaymentSettings userId={user.id} />
            </motion.div>
          )}
          {tab === 'notifications' && (
            <motion.div
              key="notifications"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              <NotificationSettings settings={settings as any} updateSettings={updateSettings as any} />
            </motion.div>
          )}
          {tab === 'privacy' && (
            <motion.div
              key="privacy"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              <PrivacySettings
                settings={settings.privacySettings as any}
                updateSettings={(newPrivacySettings) => updateSettings({ privacySettings: newPrivacySettings })}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}