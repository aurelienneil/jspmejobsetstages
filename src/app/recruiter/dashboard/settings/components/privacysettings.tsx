'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { FaLock, FaCheck } from 'react-icons/fa';
import { useSession } from 'next-auth/react';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '@/infrastructure/firebase/config';
import { PrivacyLevel } from '@/domain/entities/User';

interface PrivacySettings {
  profileVisibility: PrivacyLevel;
  messaging: 'everyone' | 'connections_only' | 'none';
  searchVisibility: {
    pseudo: PrivacyLevel.PUBLIC | PrivacyLevel.PRIVATE;
    email: PrivacyLevel.PUBLIC | PrivacyLevel.PRIVATE;
    phone: PrivacyLevel.PUBLIC | PrivacyLevel.PRIVATE;
  };
}

interface PrivacySettingsProps {
  settings: PrivacySettings | null;
  updateSettings: (newSettings: PrivacySettings) => void;
}

export const PrivacySettings = ({ settings, updateSettings }: PrivacySettingsProps) => {
  const { data: session } = useSession();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Valeurs par défaut si settings est null
  const defaultSettings: PrivacySettings = {
    profileVisibility: PrivacyLevel.PUBLIC,
    messaging: 'everyone',
    searchVisibility: {
      pseudo: PrivacyLevel.PUBLIC,
      email: PrivacyLevel.PRIVATE,
      phone: PrivacyLevel.PRIVATE,
    },
  };

  const currentSettings = settings ?? defaultSettings;

  // Fonction pour mettre à jour les paramètres dans Firestore
  const handleUpdateSettings = async (newSettings: Partial<PrivacySettings>) => {
    if (!session || !(session.user as any)?.id) {
      setError('Vous devez être connecté pour modifier les paramètres');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const userId = (session.user as any).id;
      const settingsRef = doc(db, 'users', userId, 'settings', 'profile');
      const updatedPrivacySettings: PrivacySettings = {
        profileVisibility: newSettings.profileVisibility ?? currentSettings.profileVisibility,
        messaging: newSettings.messaging ?? currentSettings.messaging,
        searchVisibility: {
          pseudo: newSettings.searchVisibility?.pseudo ?? currentSettings.searchVisibility.pseudo,
          email: newSettings.searchVisibility?.email ?? currentSettings.searchVisibility.email,
          phone: newSettings.searchVisibility?.phone ?? currentSettings.searchVisibility.phone,
        },
      };

      // Utiliser setDoc avec merge pour préserver les autres champs
      await setDoc(settingsRef, { privacySettings: updatedPrivacySettings }, { merge: true });
      updateSettings(updatedPrivacySettings);
      setSuccess('Paramètres mis à jour avec succès');
      setTimeout(() => setSuccess(null), 3000); // Effacer le message après 3s
    } catch (err: any) {
      setError('Erreur lors de la mise à jour des paramètres');
      console.error('[PrivacySettings] Erreur:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="bg-white rounded-md shadow-lg p-6 mb-6"
    >
      <h3 className="text-lg font-semibold text-blue-900 flex items-center gap-2 mb-4">
        <FaLock /> Paramètres de confidentialité
      </h3>
      {error && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-4 p-3 bg-red-100 text-red-700 rounded-md flex items-center justify-between"
        >
          <span>{error}</span>
          <button
            onClick={() => setError(null)}
            className="text-sm underline hover:text-red-900"
            aria-label="Fermer le message d'erreur"
          >
            Fermer
          </button>
        </motion.div>
      )}
      {success && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-4 p-3 bg-green-100 text-green-700 rounded-md flex items-center gap-2"
        >
          <FaCheck /> <span>{success}</span>
        </motion.div>
      )}
      <div className="space-y-6">
        {/* Visibilité du profil */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Visibilité du profil</label>
          <select
            value={currentSettings.profileVisibility ?? PrivacyLevel.PUBLIC}
            onChange={(e) =>
              handleUpdateSettings({ profileVisibility: e.target.value as PrivacyLevel })
            }
            disabled={loading || !session}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500 disabled:opacity-50"
            aria-label="Visibilité du profil"
          >
            <option value={PrivacyLevel.PUBLIC}>Public</option>
            <option value={PrivacyLevel.PRIVATE}>Privé</option>
            <option value={PrivacyLevel.CONNECTIONS_ONLY}>Uniquement les connexions</option>
          </select>
        </div>

        {/* Paramètres de messagerie */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Messagerie</label>
          <select
            value={currentSettings.messaging ?? 'everyone'}
            onChange={(e) =>
              handleUpdateSettings({ messaging: e.target.value as 'everyone' | 'connections_only' | 'none' })
            }
            disabled={loading || !session}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500 disabled:opacity-50"
            aria-label="Paramètres de messagerie"
          >
            <option value="everyone">Tout le monde</option>
            <option value="connections_only">Uniquement les connexions</option>
            <option value="none">Personne</option>
          </select>
        </div>

        {/* Visibilité dans la recherche */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Visibilité dans la recherche</label>
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <label className="text-sm text-gray-600 w-24">Pseudo</label>
              <select
                value={currentSettings.searchVisibility?.pseudo ?? PrivacyLevel.PUBLIC}
                onChange={(e) =>
                  handleUpdateSettings({
                    searchVisibility: {
                      ...currentSettings.searchVisibility,
                      pseudo: e.target.value as PrivacyLevel.PUBLIC | PrivacyLevel.PRIVATE,
                    },
                  })
                }
                disabled={loading || !session}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500 disabled:opacity-50"
                aria-label="Visibilité du pseudo"
              >
                <option value={PrivacyLevel.PUBLIC}>Public</option>
                <option value={PrivacyLevel.PRIVATE}>Privé</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <label className="text-sm text-gray-600 w-24">Email</label>
              <select
                value={currentSettings.searchVisibility?.email ?? PrivacyLevel.PRIVATE}
                onChange={(e) =>
                  handleUpdateSettings({
                    searchVisibility: {
                      ...currentSettings.searchVisibility,
                      email: e.target.value as PrivacyLevel.PUBLIC | PrivacyLevel.PRIVATE,
                    },
                  })
                }
                disabled={loading || !session}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500 disabled:opacity-50"
                aria-label="Visibilité de l'email"
              >
                <option value={PrivacyLevel.PUBLIC}>Public</option>
                <option value={PrivacyLevel.PRIVATE}>Privé</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <label className="text-sm text-gray-600 w-24">Téléphone</label>
              <select
                value={currentSettings.searchVisibility?.phone ?? PrivacyLevel.PRIVATE}
                onChange={(e) =>
                  handleUpdateSettings({
                    searchVisibility: {
                      ...currentSettings.searchVisibility,
                      phone: e.target.value as PrivacyLevel.PUBLIC | PrivacyLevel.PRIVATE,
                    },
                  })
                }
                disabled={loading || !session}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500 disabled:opacity-50"
                aria-label="Visibilité du téléphone"
              >
                <option value={PrivacyLevel.PUBLIC}>Public</option>
                <option value={PrivacyLevel.PRIVATE}>Privé</option>
              </select>
            </div>
          </div>
        </div>
      </div>
      {loading && (
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          className="mt-4 w-6 h-6 border-4 border-blue-600 border-t-transparent rounded-full"
          aria-label="Chargement"
        />
      )}
    </motion.div>
  );
};