'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { auth, db } from '@/infrastructure/firebase/config';
import { collection, query, getDocs, updateDoc, doc, getDoc } from 'firebase/firestore';
import { motion, AnimatePresence } from 'framer-motion';
import { FaBell, FaCheck, FaArrowLeft, FaUser } from 'react-icons/fa';
import { User } from '@/domain/entities/User';
import Link from 'next/link';
import { Notifications } from '@/presentation/components/notifications';

interface Notification {
  id: string;
  message: string;
  type: 'application' | 'network' | 'message' | 'support';
  isRead: boolean;
  createdAt: { seconds: number; nanoseconds: number };
}

export default function NotificationsPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [openNotificationId, setOpenNotificationId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Vérification de l'utilisateur authentifié et du rôle 'candidate'
  useEffect(() => {
    const fetchUserAndNotifications = async () => {
      setLoading(true);
      try {
        if (!auth.currentUser) {
          router.push('/auth/login?redirect=/dashboard/notifications');
          return;
        }

        const userId = auth.currentUser.uid;
        const userDoc = await getDoc(doc(db, 'users', userId));
        if (!userDoc.exists()) {
          throw new Error('Utilisateur non trouvé');
        }

        const userData = userDoc.data() as User;
        if (userData.role !== 'candidate') {
          throw new Error('Accès réservé aux demandeurs d’emploi');
        }

        setUser({
          id: userId,
          role: userData.role,
          firstName: userData.firstName ?? '',
          lastName: userData.lastName ?? '',
          email: userData.email ?? auth.currentUser.email ?? '',
        } as User);

        // Récupération des notifications
        const notificationsQuery = collection(db, `users/${userId}/notifications`);
        const notificationsSnapshot = await getDocs(notificationsQuery);
        const notificationsData = notificationsSnapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        })) as Notification[];

        setNotifications(
          notificationsData.sort((a, b) => b.createdAt.seconds - a.createdAt.seconds)
        );
      } catch (err: any) {
        console.error('[NotificationsPage] Erreur lors du chargement:', err);
        setError(err.message || 'Erreur lors du chargement des notifications');
      } finally {
        setLoading(false);
      }
    };

    fetchUserAndNotifications();
  }, [router]);

  // Marquer une notification comme lue
  const markAsRead = async (notificationId: string) => {
    try {
      const userId = auth.currentUser?.uid;
      if (!userId) return;

      await updateDoc(doc(db, `users/${userId}/notifications`, notificationId), {
        isRead: true,
      });

      setNotifications((prev) =>
        prev.map((notif) =>
          notif.id === notificationId ? { ...notif, isRead: true } : notif
        )
      );
    } catch (err) {
      console.error('[NotificationsPage] Erreur lors de la mise à jour:', err);
    }
  };

  // Toggle pour ouvrir/fermer un accordéon
  const toggleAccordion = (notificationId: string) => {
    setOpenNotificationId(openNotificationId === notificationId ? null : notificationId);
  };

  // Filtrer les notifications selon l'état du filtre
  const filteredNotifications = notifications.filter(
    (notif) => filter === 'all' || (filter === 'unread' && !notif.isRead)
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center ">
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
        <div className="bg-white rounded-lg shadow-lg p-1 max-w-md w-full mx-4 text-center border border-gray-200">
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
    <div className="min-h-screen bg-white font-sans ">
      <div className="max-w-4xl mx-auto p-1 lg:p-4">
        <h2 className="text-lg font-semibold text-blue-900 mb-6 flex items-center gap-2">
          <FaBell className="w-6 h-6" />
          Notifications
        </h2>

        {/* Tabs pour filtres */}
        <div className="mb-6 flex gap-2 border-b border-gray-200">
          <button
            onClick={() => setFilter('all')}
            className={`px-3 py-1 text-sm font-medium transition-colors duration-200 ${
              filter === 'all'
                ? 'border-b-2 border-blue-600 text-blue-600'
                : 'text-gray-600 hover:text-blue-600'
            }`}
          >
            Toutes
          </button>
          <button
            onClick={() => setFilter('unread')}
            className={`px-3 py-1 text-sm font-medium transition-colors duration-200 ${
              filter === 'unread'
                ? 'border-b-2 border-blue-600 text-blue-600'
                : 'text-gray-600 hover:text-blue-600'
            }`}
          >
            Non lues
          </button>
        </div>

        {/* Liste des notifications */}
        <AnimatePresence>
          {filteredNotifications.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="text-center py-12"
            >
              <FaUser className="w-16 h-16 text-blue-600 mx-auto mb-4" /> {/* Placeholder pour l'illustration */}
              <p className="text-gray-500 mb-4">
                Aucune notification {filter === 'unread' ? 'non lue' : ''} pour le moment.
                <Notifications/>
              </p>
              <Link
                href="/dashboard/candidate"
                className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-800 text-sm font-medium"
              >
                Retour au tableau de bord
              </Link>
            </motion.div>
          ) : (
            <ul className="space-y-4">
              {filteredNotifications.map((notification) => (
                <motion.li
                  key={notification.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.3 }}
                  className={`p-4 rounded-md shadow-sm border ${
                    notification.isRead ? 'bg-gray-50 border-gray-200' : 'bg-white border-blue-200'
                  }`}
                >
                  <button
                    className="w-full text-left"
                    onClick={() => toggleAccordion(notification.id)}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p
                          className={`text-sm ${
                            notification.isRead ? 'text-gray-600' : 'text-gray-900 font-medium'
                          }`}
                        >
                          {notification.message.length > 50
                            ? `${notification.message.substring(0, 50)}...`
                            : notification.message}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          {new Date(notification.createdAt.seconds * 1000).toLocaleString('fr-FR')}
                        </p>
                      </div>
                      {!notification.isRead && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            markAsRead(notification.id);
                          }}
                          className="text-blue-600 hover:text-blue-800"
                          title="Marquer comme lue"
                        >
                          <FaCheck className="w-5 h-5" />
                        </button>
                      )}
                    </div>
                  </button>
                  <AnimatePresence>
                    {openNotificationId === notification.id && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.3 }}
                        className="mt-2 text-sm text-gray-700"
                      >
                        {notification.message}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.li>
              ))}
            </ul>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}