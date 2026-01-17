'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaBell, FaTrash, FaChevronDown, FaChevronUp } from 'react-icons/fa';
import { useSession } from 'next-auth/react';
import { db } from '@/infrastructure/firebase/config';
import { onSnapshot, doc, deleteDoc } from 'firebase/firestore';
import { useAlert } from './AlertProvider';
import { translations } from '@/app/translations/translations';
interface Notification {
  id: string;
  userId: string;
  type: 'CONNECTION_REQUEST' | 'CONNECTION_ACCEPTED' | 'CONNECTION_REJECTED' | 'CONNECTION_DELETED';
  connectionId: string;
  message: string;
  createdAt: Date;
}
const t = translations.fr;

export const Notifications = () => {
  const { data: session, status } = useSession();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const { showAlert } = useAlert();

  // Détecter le mode hors ligne
  useEffect(() => {
    const unsubscribe = onSnapshot(
      doc(db, 'test', 'test-id'),
      () => setIsOffline(false),
      (error) => {
        if (error.code === 'unavailable') {
          setIsOffline(true);
          showAlert(t.offline, 'info');
        }
      }
    );
    return () => unsubscribe();
  }, [showAlert]);

  // Récupérer les notifications
  const fetchNotifications = async (type?: Notification['type']) => {
    if (!session) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/notifications${type ? `?type=${type}` : ''}`);
      const data = await res.json();
      if (data.error) {
        showAlert(data.error, 'error');
      } else {
        setNotifications(data.notifications);
      }
    } catch (error) {
      showAlert(t.notification_load_error || 'Erreur lors du chargement des notifications', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Supprimer une notification
  const handleDeleteNotification = async (notificationId: string) => {
    if (!session) return;
    try {
      await deleteDoc(doc(db, 'notifications', notificationId));
      showAlert(t.notification_deleted, 'success');
      fetchNotifications();
    } catch (error) {
      showAlert(t.notification_delete_error || 'Erreur lors de la suppression de la notification', 'error');
    }
  };

  // Basculer l'état de l'accordéon
  const toggleAccordion = (id: string) => {
    setExpandedId(expandedId === id ? null : id);
  };

  // Charger les notifications à l'authentification
  useEffect(() => {
    if (status === 'authenticated') {
      fetchNotifications();
    }
  }, [status]);

  if (status === 'loading') {
    return <div className="text-center py-8">Chargement...</div>;
  }

  if (!session) {
    return <div className="text-center py-8">{t.unauthorized || 'Veuillez vous connecter pour voir vos notifications.'}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="container mx-auto px-4 py-8 max-w-3xl"
    >
      {isOffline && (
        <div className="bg-yellow-100 text-yellow-800 p-4 rounded-md mb-4">
          {t.offline}
        </div>
      )}
      <h3 className="text-lg font-semibold text-blue-900 flex items-center gap-2 mb-4">
        <FaBell /> Mes Notifications
      </h3>
      <div className="flex flex-wrap gap-4 mb-6">
        <button
          onClick={() => fetchNotifications()}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
        >
          Toutes
        </button>
        <button
          onClick={() => fetchNotifications('CONNECTION_REQUEST')}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
        >
          Demandes
        </button>
        <button
          onClick={() => fetchNotifications('CONNECTION_ACCEPTED')}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
        >
          Acceptées
        </button>
        <button
          onClick={() => fetchNotifications('CONNECTION_REJECTED')}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
        >
          Rejetées
        </button>
        <button
          onClick={() => fetchNotifications('CONNECTION_DELETED')}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
        >
          Supprimées
        </button>
      </div>
      {loading && (
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          className="w-6 h-6 border-4 border-blue-600 border-t-transparent rounded-full mx-auto"
        />
      )}
      <div className="space-y-4">
        {notifications.length === 0 && !loading && (
          <p className="text-gray-600 text-center">Aucune notification trouvée.</p>
        )}
        <AnimatePresence>
          {notifications.map((notification) => (
            <motion.div
              key={notification.id}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3 }}
              className="bg-white rounded-md shadow overflow-hidden"
            >
              <div
                className="flex items-center justify-between p-4 cursor-pointer"
                onClick={() => toggleAccordion(notification.id)}
              >
                <div className="flex-1">
                  <p className="font-medium text-gray-800">{notification.message}</p>
                  <p className="text-sm text-gray-500">
                    {new Date(notification.createdAt).toLocaleString('fr-FR')}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteNotification(notification.id);
                    }}
                    className="p-2 bg-red-600 text-white rounded-full hover:bg-red-700 transition-colors"
                    aria-label="Supprimer la notification"
                  >
                    <FaTrash />
                  </button>
                  {expandedId === notification.id ? <FaChevronUp /> : <FaChevronDown />}
                </div>
              </div>
              <AnimatePresence>
                {expandedId === notification.id && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    className="p-4 bg-gray-50 border-t border-gray-200"
                  >
                    <p className="text-sm">
                      <span className="font-semibold">Type :</span>{' '}
                      {notification.type === 'CONNECTION_REQUEST'
                        ? 'Demande de connexion'
                        : notification.type === 'CONNECTION_ACCEPTED'
                        ? 'Connexion acceptée'
                        : notification.type === 'CONNECTION_REJECTED'
                        ? 'Connexion rejetée'
                        : 'Connexion supprimée'}
                    </p>
                    <p className="text-sm">
                      <span className="font-semibold">ID de connexion :</span> {notification.connectionId}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </motion.div>
  );
};