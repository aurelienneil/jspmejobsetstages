'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { motion, AnimatePresence } from 'framer-motion';
import { db, storage } from '@/infrastructure/firebase/config';
import { collection, query, getDocs, addDoc, doc, arrayUnion, updateDoc, getDoc } from 'firebase/firestore';
import { FaUsers, FaSearch, FaPlus, FaShareAlt, FaTimes } from 'react-icons/fa';
import { User, Group, GroupMembership, GroupInvitation, GroupType, GroupRole, InvitationStatus, Conversation, PrivacyLevel } from '@/domain/entities/User';
import Link from 'next/link';
import GroupCard from '../components/GroupCard';
import MemberList from '../components/MemberList';
import GroupChat from '../components/Groupchat';

// Interface pour les membres affichés
interface Member {
  id: string;
  firstName: string;
  lastName: string;
  role: GroupRole;
}
// Use cases (exportés pour GroupChat)
export const fetchGroupsUseCase = async () => {
  const groupsSnapshot = await getDocs(collection(db, 'groups'));
  return groupsSnapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  })) as Group[];
};

export const fetchJoinedGroupsUseCase = async (userId: string, groups: Group[]) => {
  return groups.filter((group) => group.members.includes(userId));
};

export const createGroupUseCase = async (userId: string, name: string, description: string, type: GroupType, privacyLevel: PrivacyLevel) => {
  const newGroupRef = await addDoc(collection(db, 'groups'), {
    name,
    description,
    type,
    ownerId: userId,
    admins: [userId],
    members: [userId],
    blockedUsers: [],
    createdAt: new Date(),
    updatedAt: new Date(),
    privacyLevel,
    maxMembers: null,
    invitations: [],
  });
  return { id: newGroupRef.id, name, description, type, ownerId: userId, admins: [userId], members: [userId], blockedUsers: [], createdAt: new Date(), updatedAt: new Date(), privacyLevel, maxMembers: null, invitations: [] } as unknown as Group;
};

export const joinGroupUseCase = async (userId: string, groupId: string) => {
  await updateDoc(doc(db, 'groups', groupId), {
    members: arrayUnion(userId),
  });
  await updateDoc(doc(db, 'users', userId), {
    groupsJoined: arrayUnion({ groupId, role: GroupRole.MEMBER, joinedAt: new Date(), isBlocked: false }),
  });
};

export const shareGroupUseCase = (groupId: string) => {
  const shareLink = `${window.location.origin}/groups/${groupId}`;
  navigator.clipboard.writeText(shareLink).then(() => alert('Lien copié !'));
};

export const fetchMembersUseCase = async (memberIds: string[]) => {
  const members: Member[] = [];
  for (const id of memberIds) {
    const userDoc = await getDoc(doc(db, 'users', id));
    if (userDoc.exists()) {
      const userData = userDoc.data() as User;
      members.push({
        id,
        firstName: userData.firstName ?? 'Inconnu',
        lastName: userData.lastName ?? '',
        role: userData.groupsJoined?.find((g) => g.groupId === id)?.role ?? GroupRole.MEMBER,
      });
    }
  }
  return members;
};

export const startConversationUseCase = async (userId: string, recipientId: string) => {
  const conversationRef = await addDoc(collection(db, 'conversations'), {
    participants: [userId, recipientId],
    lastMessageAt: new Date(),
    isBlocked: false,
    messages: [],
  });
  await updateDoc(doc(db, 'users', userId), {
    conversations: arrayUnion({ id: conversationRef.id, participants: [userId, recipientId], lastMessageAt: new Date(), isBlocked: false, messages: [] }),
  });
  await updateDoc(doc(db, 'users', recipientId), {
    conversations: arrayUnion({ id: conversationRef.id, participants: [userId, recipientId], lastMessageAt: new Date(), isBlocked: false, messages: [] }),
  });
  return conversationRef.id;
};

export const blockUserUseCase = async (userId: string, blockedUserId: string) => {
  await updateDoc(doc(db, 'users', userId), {
    blockedUsers: arrayUnion(blockedUserId),
    activityLogs: arrayUnion({ action: 'blocked_user', targetId: blockedUserId, timestamp: new Date() }),
  });
};

export const reportMessageUseCase = async (groupId: string, messageId: string) => {
  await updateDoc(doc(db, 'groups', groupId, 'messages', messageId), {
    isReported: true,
  });
};

export const blockGroupUseCase = async (userId: string, groupId: string) => {
  await updateDoc(doc(db, 'users', userId), {
    blockedGroups: arrayUnion(groupId),
    activityLogs: arrayUnion({ action: 'blocked_group', targetId: groupId, timestamp: new Date() }),
  });
};

export default function GroupsPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [user, setUser] = useState<User | null>(null);
  const [groups, setGroups] = useState<Group[]>([]);
  const [joinedGroups, setJoinedGroups] = useState<Group[]>([]);
  const [tab, setTab] = useState<'my' | 'discover'>('my');
  const [selectedGroup, setSelectedGroup] = useState<Group | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [groupDescription, setGroupDescription] = useState('');
  const [groupType, setGroupType] = useState<GroupType>(GroupType.NETWORKING);
  const [groupPrivacy, setGroupPrivacy] = useState<PrivacyLevel>(PrivacyLevel.PUBLIC);
  const [showMembers, setShowMembers] = useState<string | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fermer le chat lors du blocage du groupe
  useEffect(() => {
    const handleCloseGroupChat = () => {
      setSelectedGroup(null);
    };
    window.addEventListener('closeGroupChat', handleCloseGroupChat);
    return () => window.removeEventListener('closeGroupChat', handleCloseGroupChat);
  }, []);

  // Vérification de l'utilisateur authentifié et du rôle 'candidate'
  useEffect(() => {
    if (status === 'loading') return;
    if (!session) {
      router.push('/auth/login?redirect=/dashboard/groups');
      return;
    }

    const fetchUserAndGroups = async () => {
      setLoading(true);
      try {
        const userId = (session.user as any).id;
        const userDoc = await getDoc(doc(db, 'users', userId));
        if (!userDoc.exists()) {
          throw new Error('Utilisateur non trouvé');
        }

        const userData = userDoc.data() as User;
        if (userData.role !== 'recruiter') {
          throw new Error('Accès réservé aux demandeurs d’emploi');
        }

        setUser({
          id: userId,
          role: userData.role,
          firstName: userData.firstName ?? '',
          lastName: userData.lastName ?? '',
          email: userData.email ?? (session?.user as any ).email ?? '',
          groupsJoined: userData.groupsJoined ?? [],
          groupsCreated: userData.groupsCreated ?? [],
          blockedGroups: userData.blockedGroups ?? [],
          groupInvitationsSent: userData.groupInvitationsSent ?? [],
          groupInvitationsReceived: userData.groupInvitationsReceived ?? [],
          conversations: userData.conversations ?? [],
          activityLogs: userData.activityLogs ?? [],
          blockedUsers: userData.blockedUsers ?? [],
        } as User);

        const groups = await fetchGroupsUseCase();
        const joined = await fetchJoinedGroupsUseCase(userId, groups);
        setGroups(groups);
        setJoinedGroups(joined);
      } catch (err: any) {
        console.error('[GroupsPage] Erreur lors du chargement:', err);
        setError(err.message || 'Erreur lors du chargement des groupes');
      } finally {
        setLoading(false);
      }
    };

    fetchUserAndGroups();
  }, [session, status, router]);

  // Récupérer les membres d’un groupe
  useEffect(() => {
    if (showMembers) {
      const fetchMembers = async () => {
        const group = groups.find((g) => g.id === showMembers);
        if (group) {
          const membersData = await fetchMembersUseCase(group.members);
          setMembers(membersData);
        }
      };
      fetchMembers();
    }
  }, [showMembers, groups]);

  // Créer un nouveau groupe
  const createGroup = async () => {
    try {
      const userId = (session?.user as any).id;
      if (!userId || !groupName.trim()) return;

      const newGroup = await createGroupUseCase(userId, groupName, groupDescription, groupType, groupPrivacy);
      setGroupName('');
      setGroupDescription('');
      setGroupType(GroupType.NETWORKING);
      setGroupPrivacy(PrivacyLevel.PUBLIC);
      setShowCreateForm(false);
      setTab('my');
      setGroups([...groups, newGroup]);
      setJoinedGroups([...joinedGroups, newGroup]);
      await updateDoc(doc(db, 'users', userId), {
        groupsCreated: arrayUnion(newGroup.id),
        activityLogs: arrayUnion({ action: 'created_group', targetId: newGroup.id, timestamp: new Date() }),
      });
    } catch (err) {
      console.error('[GroupsPage] Erreur lors de la création du groupe:', err);
    }
  };

  // Rejoindre un groupe
  const joinGroup = async (groupId: string) => {
    try {
      const userId = (session?.user as any).id;
      if (!userId) return;

      await joinGroupUseCase(userId, groupId);
      const updatedGroups = groups.map((g) => g.id === groupId ? { ...g, members: [...g.members, userId] } : g);
      setGroups(updatedGroups);
      setJoinedGroups([...joinedGroups, updatedGroups.find((g) => g.id === groupId)!]);
      setTab('my');
      await updateDoc(doc(db, 'users', userId), {
        activityLogs: arrayUnion({ action: 'joined_group', targetId: groupId, timestamp: new Date() }),
      });
    } catch (err) {
      console.error('[GroupsPage] Erreur lors du rejoindre du groupe:', err);
    }
  };

  // Partager un groupe
  const shareGroup = (groupId: string) => {
    shareGroupUseCase(groupId);
    const userId = (session?.user as any).id;
    if (userId) {
      updateDoc(doc(db, 'users', userId), {
        activityLogs: arrayUnion({ action: 'shared_group', targetId: groupId, timestamp: new Date() }),
      });
    }
  };

  // Ouvrir le chat d’un groupe
  const openGroupChat = (group: Group) => {
    setSelectedGroup(group);
    setShowMembers(null);
  };

  // Afficher la liste des membres
  const viewMembers = (groupId: string) => {
    setShowMembers(groupId);
  };

  // Démarrer une conversation privée
  const startConversation = async (memberId: string) => {
    try {
      const userId = (session?.user as any).id;
      if (!userId) return;

      const existingConversation = user?.conversations?.find(
        (conv) => conv.participants.includes(userId) && conv.participants.includes(memberId)
      );
      if (!existingConversation) {
        const conversationId = await startConversationUseCase(userId, memberId);
        await updateDoc(doc(db, 'users', userId), {
          activityLogs: arrayUnion({ action: 'started_conversation', targetId: memberId, timestamp: new Date() }),
        });
      }
      setShowMembers(null);
      router.push('/dashboard/interactions');
    } catch (err) {
      console.error('[GroupsPage] Erreur lors du démarrage de la conversation:', err);
    }
  };

  if (status === 'loading' || loading) {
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

  if (!session || error || !user) {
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
    <div className="min-h-screen w-full bg-gradient-to-br from-blue-50 to-indigo-50 font-sans">
      <div className="max-w-6xl mx-auto p-1 lg:p-2">
        {/* Tabs */}
        <div className="mb-8 bg-white/80 backdrop-blur-md rounded-lg shadow-lg overflow-hidden">
          <div className="flex border-b border-gray-200">
            <motion.button
              onClick={() => setTab('my')}
              className={`flex-1 py-4 text-sm font-medium text-center transition-all duration-300 ${
                tab === 'my' ? 'bg-blue-600 text-white shadow-inner' : 'text-gray-600 hover:text-blue-600 hover:bg-gray-100'
              }`}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              Mes groupes
            </motion.button>
            <motion.button
              onClick={() => setTab('discover')}
              className={`flex-1 py-4 text-sm font-medium text-center transition-all duration-300 ${
                tab === 'discover' ? 'bg-blue-600 text-white shadow-inner' : 'text-gray-600 hover:text-blue-600 hover:bg-gray-100'
              }`}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              Découvrir
            </motion.button>
          </div>
        </div>

        {/* Contenu des tabs */}
        <AnimatePresence mode="wait">
          {tab === 'my' ? (
            <motion.div
              key="my"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.4 }}
            >
              {joinedGroups.length === 0 ? (
                <div className="text-center py-12">
                  <FaUsers className="w-16 h-16 text-blue-600 mx-auto mb-4" />
                  <p className="text-gray-500 mb-4">Vous n’avez pas encore rejoint de groupe.</p>
                  <motion.button
                    onClick={() => setTab('discover')}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <FaSearch className="w-4 h-4" />
                    Découvrir des groupes
                  </motion.button>
                </div>
              ) : (
                <ul className="space-y-4">
                  {joinedGroups.map((group) => (
                    <motion.li
                      key={group.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3 }}
                      className="p-4 rounded-lg shadow-sm border border-gray-200"
                    >
                      <GroupCard
                        group={group}
                        isJoined={true}
                        userRole={user.groupsJoined?.find((g) => g.groupId === group.id)?.role ?? GroupRole.MEMBER}
                        onSelect={() => openGroupChat(group)}
                        onShare={() => shareGroup(group.id)}
                        onBlockGroup={() => blockGroupUseCase(user.id, group.id)}
                      />
                    </motion.li>
                  ))}
                </ul>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="discover"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.4 }}
            >
              <motion.button
                onClick={() => setShowCreateForm(true)}
                className="mb-6 inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <FaPlus className="w-4 h-4" />
                Créer un groupe
              </motion.button>
              <AnimatePresence>
                {showCreateForm && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.3 }}
                    className="mb-6 bg-white/90 backdrop-blur-sm rounded-lg shadow-md p-4"
                  >
                    <h3 className="text-sm font-medium text-blue-900 mb-4">Créer un nouveau groupe</h3>
                    <input
                      type="text"
                      value={groupName}
                      onChange={(e) => setGroupName(e.target.value)}
                      placeholder="Nom du groupe"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md mb-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500 text-sm"
                    />
                    <textarea
                      value={groupDescription}
                      onChange={(e) => setGroupDescription(e.target.value)}
                      placeholder="Description du groupe"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md mb-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500 text-sm"
                      rows={3}
                    />
                    <select
                      value={groupType}
                      onChange={(e) => setGroupType(e.target.value as GroupType)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md mb-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500 text-sm"
                    >
                      {Object.values(GroupType).map((type) => (
                        <option key={type} value={type}>{type.charAt(0).toUpperCase() + type.slice(1)}</option>
                      ))}
                    </select>
                    <select
                      value={groupPrivacy}
                      onChange={(e) => setGroupPrivacy(e.target.value as PrivacyLevel)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md mb-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500 text-sm"
                    >
                      {Object.values(PrivacyLevel).map((level) => (
                        <option key={level} value={level}>{level.charAt(0).toUpperCase() + level.slice(1)}</option>
                      ))}
                    </select>
                    <div className="flex gap-2">
                      <motion.button
                        onClick={createGroup}
                        className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm"
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                      >
                        <FaPlus className="w-4 h-4" />
                        Créer
                      </motion.button>
                      <motion.button
                        onClick={() => setShowCreateForm(false)}
                        className="inline-flex items-center gap-2 px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 text-sm"
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                      >
                        <FaTimes className="w-4 h-4" />
                        Annuler
                      </motion.button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
              <ul className="space-y-4">
                {groups.filter((group) => !group.members.includes(user.id) && !user.blockedGroups?.includes(group.id)).map((group) => (
                  <motion.li
                    key={group.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                    className="p-4 rounded-lg shadow-sm border border-gray-200"
                  >
                    <GroupCard
                      group={group}
                      isJoined={false}
                      userRole={GroupRole.MEMBER}
                      onJoin={() => joinGroup(group.id)}
                      onShare={() => shareGroup(group.id)}
                      onViewMembers={() => viewMembers(group.id)}
                    />
                  </motion.li>
                ))}
              </ul>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Liste des membres */}
        <AnimatePresence>
          {showMembers && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
            >
              <motion.div
                initial={{ scale: 0.95 }}
                animate={{ scale: 1 }}
                className="bg-white/90 backdrop-blur-sm rounded-lg p-6 max-w-md w-full mx-4"
              >
                <MemberList members={members} groupId={showMembers} onMessage={startConversation} />
                <motion.button
                  onClick={() => setShowMembers(null)}
                  className="mt-4 inline-block px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 text-sm"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  Fermer
                </motion.button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Chat du groupe sélectionné */}
        <AnimatePresence>
          {selectedGroup && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
            >
              <motion.div
                initial={{ scale: 0.95 }}
                animate={{ scale: 1 }}
                className="bg-white/90 backdrop-blur-sm rounded-lg p-6 max-w-md w-full mx-4"
              >
                <GroupChat groupId={selectedGroup.id} groupName={selectedGroup.name} onViewMembers={() => viewMembers(selectedGroup.id)} user={user} setUser={setUser} />
                <motion.button
                  onClick={() => setSelectedGroup(null)}
                  className="mt-4 inline-block px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 text-sm"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  Fermer
                </motion.button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
