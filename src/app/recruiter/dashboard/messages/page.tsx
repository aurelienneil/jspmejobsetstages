// @ts-nocheck
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { motion } from 'framer-motion';
import { db } from '@/infrastructure/firebase/config';
import { collection, query, where, getDoc, doc, onSnapshot } from 'firebase/firestore';
import { User, Conversation, PrivacyLevel } from '@/domain/entities/User';
import Link from 'next/link';
import FollowersSection from './components/FollowerSection';
import GroupsPage from './groups copy/grouPpage';
import MessagesPage from '@/app/messages/page';

type Tab = 'groups' | 'followed' | 'chats';

interface Filter {
  search: string;
  sortBy: 'date' | 'jobRelated';
}

export default function MessagesPages() {
  const router = useRouter();
  const { data: session, status } = useSession();

  const [user, setUser] = useState<User | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [groupConversations, setGroupConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);

  const [activeTab, setActiveTab] = useState<Tab>('chats');
  const [filter, setFilter] = useState<Filter>({ search: '', sortBy: 'date' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Vérification session & rôle + fetch données
  useEffect(() => {
    if (status === 'loading') return;

    if (!session) {
      router.push('/auth/login?redirect=/dashboard/messages');
      return;
    }

    const fetchUserAndConversations = async () => {
      setLoading(true);
      try {
        const userId = (session.user as any).id;
        const userDocSnap = await getDoc(doc(db, 'users', userId));
        if (!userDocSnap.exists()) {
          throw new Error('Utilisateur non trouvé');
        }
        const userData = userDocSnap.data() as User;
        if (userData.role !== 'recruiter') {
          // si ce n’est pas recruteur, rediriger ou montrer message
          router.push('/unauthorized');
          return;
        }

        setUser({
          id: userId,
          role: userData.role,
          firstName: userData.firstName ?? '',
          lastName: userData.lastName ?? '',
          email: userData.email ?? session.user?.email ?? '',
          conversations: userData.conversations ?? [],
          blockedUsers: userData.blockedUsers ?? [],
          privacySettings: userData.privacySettings ?? { messaging: PrivacyLevel.CONNECTIONS_ONLY },
          activityLogs: userData.activityLogs ?? [],
          followers: userData.followers ?? [],
          following: userData.following ?? [],
        });
        
        // écoute des conversations DM
        const convQuery = query(
          collection(db, 'conversations'),
          where('participants', 'array-contains', userId)
        );
        const unsubscribeConv = onSnapshot(convQuery, (snap) => {
          const convs = snap.docs.map(docSnap => {
            const data = docSnap.data();
            // Assure-toi que `lastMessageAt` est un Date
            return {
              id: docSnap.id,
              participants: data.participants,
              lastMessageAt: data.lastMessageAt ? data.lastMessageAt.toDate ? data.lastMessageAt.toDate() : new Date(data.lastMessageAt) : new Date(),
              isBlocked: data.isBlocked || false,
              messages: data.messages ?? [],
              relatedJob: data.relatedJob ?? null,
            } as Conversation;
          });
          setConversations(convs);
        });

        // écoute des conversations de groupe
        const grpQuery = query(
          collection(db, 'groups'),
          where('members', 'array-contains', userId)
        );
        const unsubscribeGroups = onSnapshot(grpQuery, (snap) => {
          const grpConvs = snap.docs.map(docSnap => {
            const data = docSnap.data();
            return {
              id: docSnap.id,
              participants: data.members,
              lastMessageAt: data.lastMessageAt ? data.lastMessageAt.toDate ? data.lastMessageAt.toDate() : new Date(data.lastMessageAt) : new Date(),
              isBlocked: data.isBlocked || false,
              messages: [],  // tu peux choisir de charger les messages groupe aussi
              relatedJob: data.relatedJob ?? null,
            } as Conversation;
          });
          setGroupConversations(grpConvs);
        });

        // nettoyage des listeners
        return () => {
          unsubscribeConv();
          unsubscribeGroups();
        };

      } catch (err: any) {
        console.error('Erreur dans fetchUserAndConversations:', err);
        setError(err.message || 'Erreur lors du chargement des messages');
      } finally {
        setLoading(false);
      }
    };

    fetchUserAndConversations();
  }, [session, status, router]);

  // fonction pour lancer une nouvelle conversation depuis MessageChat (ou d’ailleurs)





  if (status === 'loading' || loading) {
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

  if (!session || error || !user) {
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
    <div className="min-h-screen  bg-white font-sans ">
      <div className="  w-full mx-auto">
        {/* Tabs */}
        <div className="flex  pt-1 pl-1 gap-4 mb-1">
          {(['chats','groups','followed'] as Tab[]).map(tab => (
            <button
              key={tab}
              onClick={() => {
                setActiveTab(tab);
                setSelectedConversation(null); // fermer la conversation en cours si on change d’onglet
              }}
              className={`px-4 py-2 rounded-md text-sm font-medium ${
                activeTab === tab ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-800 hover:bg-gray-300'
              }`}
            >
              {tab === 'chats' ? 'Chats' : tab === 'groups' ? 'Groupes' : 'Suivis'}
            </button>
          ))}
        </div>

        {activeTab === 'chats' && (
          <>
           <MessagesPage/>
          </>
        )}

        {activeTab === 'groups' && <GroupsPage />}
        {/* Section des suiveurs */}
        <FollowersSection followers={user.followers || []} />
      </div>
    </div>
  );
}
