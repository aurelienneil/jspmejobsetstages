'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { auth, db } from '@/infrastructure/firebase/config';
import { doc, getDoc } from 'firebase/firestore';
import { FaComments, FaUserCheck, FaPlus, FaHeart, FaCalendarAlt } from 'react-icons/fa';
import { User } from '@/domain/entities/User';
import Link from 'next/link';
import InteractionList from './components/InteractionList';
import FollowedEnterprises from './components/FollowedEntreprises';
import PostManager from './components/PostManager';
import RecentPosts from './components/RecentPost';
import LeisureInteractions from './components/LeisureInteractions';
import MessagesPage from './components/Messages';
import { Connections } from '@/presentation/components/connection';

export default function InteractionsPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [tab, setTab] = useState<'messages' | 'suivis' | 'posts' | 'amusezVous'>('messages');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchUser = async () => {
      setLoading(true);
      try {
        if (!auth.currentUser) {
          router.push('/auth/login?redirect=/dashboard/interactions');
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
      } catch (err: any) {
        console.error('[InteractionsPage] Erreur lors du chargement:', err);
        setError(err.message || 'Erreur lors du chargement des données');
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, [router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 flex items-center justify-center pt-[64px]">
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
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 flex items-center justify-center pt-[64px]">
        <div className="bg-white/90 backdrop-blur-sm rounded-lg shadow-lg p-6 max-w-md w-full mx-4 text-center border border-gray-200">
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
    <div className="min-h-screen  w-full font-sans ">
      <div className="w-full mx-auto  lg:p-3">

        {/* Tabs avec backdrop blur et transparence */}
        <div className=" bg-white/80 backdrop-blur-md rounded-lg shadow-lg overflow-hidden">
          <div className="flex border-b border-gray-200">
            <motion.button
              onClick={() => setTab('messages')}
              className={`flex-1 py-4 text-sm font-medium text-center transition-all duration-300 ${
                tab === 'messages' 
                  ? 'bg-blue-600 text-white shadow-inner' 
                  : 'text-gray-600 hover:text-blue-600 hover:bg-gray-100'
              }`}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              Messages
            </motion.button>
            <motion.button
              onClick={() => setTab('suivis')}
              className={`flex-1 py-4 text-sm font-medium text-center transition-all duration-300 ${
                tab === 'suivis' 
                  ? 'bg-blue-600 text-white shadow-inner' 
                  : 'text-gray-600 hover:text-blue-600 hover:bg-gray-100'
              }`}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              Suivis
            </motion.button>
            <motion.button
              onClick={() => setTab('posts')}
              className={`flex-1 py-4 text-sm font-medium text-center transition-all duration-300 ${
                tab === 'posts' 
                  ? 'bg-blue-600 text-white shadow-inner' 
                  : 'text-gray-600 hover:text-blue-600 hover:bg-gray-100'
              }`}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              Mes posts
            </motion.button>
           
          </div>
        </div>

        {/* Contenu des tabs */}
        <AnimatePresence mode="wait">
          {tab === 'messages' && (
           
              <MessagesPage />
          )}
          {tab === 'suivis' && (
            <motion.div
              key="suivis"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.4 }}
              className="bg-white/90 backdrop-blur-sm rounded-lg shadow-md p-6"
            >
              <Connections/>
            </motion.div>
          )}
          {tab === 'posts' && (
            <motion.div
              key="posts"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.4 }}
              className="bg-white/90 backdrop-blur-sm rounded-lg shadow-md p-6"
            >
              <PostManager userId={user.id} />
              <RecentPosts userId={user.id} />
            </motion.div>
          )}
          {tab === 'amusezVous' && (
            <motion.div
              key="amusezVous"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.4 }}
              className="bg-white/90 backdrop-blur-sm rounded-lg shadow-md p-6"
            >
              <LeisureInteractions userId={user.id} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}