'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { db } from '@/infrastructure/firebase/config';
import {
  collection,
  query,
  where,
  orderBy,
  onSnapshot,
  Timestamp,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  addDoc,
  getDocs,
} from 'firebase/firestore';
import { useSession } from 'next-auth/react';
import { FaPaperPlane } from 'react-icons/fa';
import { User, Role, PrivacyLevel } from '@/domain/entities/User';
import { previewMessage } from '@/domain/utilities/utils';

interface Message {
  id: string;
  senderId: string;
  content: string;
  timestamp: Date;
}

interface Conversation {
  id: string;
  participants: string[];
  lastMessage: string;
  lastMessageTimestamp: Date;
}

export default function MessagesPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const recipientParam = searchParams.get('recipient'); // Peut être un ID, pseudo ou numéro
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [recipientCache, setRecipientCache] = useState<{ [key: string]: User }>({});
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [conversationLoading, setConversationLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Scroll automatique vers le dernier message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Charger les conversations
  useEffect(() => {
    if (status === 'loading') return;
    if (!session) {
      router.push('/auth/login?redirect=/messages');
      return;
    }

    const userId = (session.user as any).id;
    const q = query(
      collection(db, 'conversations'),
      where('participants', 'array-contains', userId),
      orderBy('lastMessageTimestamp', 'desc')
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const convos: Conversation[] = snapshot.docs.map(
        (doc) =>
          ({
            id: doc.id,
            ...doc.data(),
            lastMessageTimestamp: doc.data().lastMessageTimestamp?.toDate() || new Date(),
          } as Conversation)
      );
      setConversations(convos);
    }, (err) => {
      setError('Erreur lors du chargement des conversations');
      console.error('[Messages] Erreur:', err);
    });

    return () => unsubscribe();
  }, [session, status, router]);

  // Charger le destinataire depuis Firestore et mettre en cache
  const fetchRecipient = async (recipientId: string): Promise<User | null> => {
    if (recipientCache[recipientId]) {
      return recipientCache[recipientId];
    }

    try {
      const userDoc = await getDoc(doc(db, 'users', recipientId));
      if (!userDoc.exists()) {
        return null;
      }

      const userData = userDoc.data();
      const user: User = {
        id: userDoc.id,
        email: userData.email || '',
        role: userData.role || Role.CANDIDATE,
        firstName: userData.firstName || '',
        lastName: userData.lastName || '',
        pseudo: userData.pseudo || '',
        bio: userData.bio || '',
        profilePictureUrl: userData.profilePictureUrl || '',
        privacySettings: userData.privacySettings || {
          profileVisibility: 'public',
          messaging: 'everyone',
          searchVisibility: { pseudo: 'public', email: 'private', phone: 'private' },
        },
        connections: userData.connections || [],
        verified: userData.verified,
        isActive: userData.isActive,
        createdAt: userData.createdAt,
        updatedAt: userData.updatedAt
      };

      setRecipientCache((prev) => ({ ...prev, [recipientId]: user }));
      return user;
    } catch (err) {
      console.error('[Messages] Erreur lors du chargement du destinataire:', err);
      return null;
    }
  };

  // Charger le destinataire et la conversation depuis recipientParam
  useEffect(() => {
    const fetchRecipientAndConversation = async () => {
      if (!recipientParam || !session) return;
      setSearchLoading(true);
      try {
        let userDoc;
        const userId = (session.user as any).id;

        // Recherche par ID
        userDoc = await getDoc(doc(db, 'users', recipientParam));

        // Recherche par pseudo si pas un ID
        if (!userDoc.exists()) {
          const q = query(collection(db, 'users'), where('pseudo', '==', recipientParam));
          const snap = await getDocs(q);
          if (!snap.empty) userDoc = snap.docs[0];
        }

        // Recherche par numéro de téléphone si pas un pseudo
        if (!userDoc.exists()) {
          const q = query(collection(db, 'users'), where('phoneNumber', '==', recipientParam));
          const snap = await getDocs(q);
          if (!snap.empty) userDoc = snap.docs[0];
        }

        if (!userDoc.exists()) {
          setError('Utilisateur non trouvé');
          return;
        }

        const userData = userDoc.data();
        const recipient: User = {
          id: userDoc.id,
          email: userData.email || '',
          role: userData.role || Role.CANDIDATE,
          firstName: userData.firstName || '',
          lastName: userData.lastName || '',
          pseudo: userData.pseudo || '',
          bio: userData.bio || '',
          profilePictureUrl: userData.profilePictureUrl || '',
          privacySettings: userData.privacySettings || {
            profileVisibility: 'public',
            messaging: 'everyone',
            searchVisibility: { pseudo: 'public', email: 'private', phone: 'private' },
          },
          connections: userData.connections || [],
          verified: userData.verified,
          isActive: userData.isActive,
          createdAt: userData.createdAt,
          updatedAt: userData.updatedAt
        };

        // Vérifier les permissions de messagerie
        if (
          recipient.privacySettings?.messaging === 'connections_only' &&
          !recipient.connections?.includes(userId)
        ) {
          setError('Vous devez être connecté à cet utilisateur pour lui envoyer un message');
          return;
        }

        // Vérifier la visibilité du numéro de téléphone
        if (
          recipientParam.startsWith('tel:') &&
          recipient.privacySettings?.searchVisibility.phone !== 'public'
        ) {
          setError('Ce numéro de téléphone n\'est pas accessible publiquement');
          return;
        }

        setRecipientCache((prev) => ({ ...prev, [recipient.id]: recipient }));

        // Chercher ou créer une conversation
        const conversationId = [userId, recipient.id].sort().join('_');
        const convoRef = doc(db, 'conversations', conversationId);
        const convoDoc = await getDoc(convoRef);

        if (!convoDoc.exists()) {
          await setDoc(convoRef, {
            participants: [userId, recipient.id],
            lastMessage: '',
            lastMessageTimestamp: Timestamp.fromDate(new Date()),
          });
        }

        setSelectedConversation({
          id: conversationId,
          participants: [userId, recipient.id],
          lastMessage: convoDoc.data()?.lastMessage || '',
          lastMessageTimestamp: convoDoc.data()?.lastMessageTimestamp?.toDate() || new Date(),
        });
      } catch (err: any) {
        setError(err.message || 'Erreur lors du chargement du destinataire');
        console.error('[Messages] Erreur:', err);
      } finally {
        setSearchLoading(false);
      }
    };

    fetchRecipientAndConversation();
  }, [recipientParam, session]);

  // Charger les messages de la conversation sélectionnée
  useEffect(() => {
    if (!selectedConversation || !session) return;

    setConversationLoading(true);
    const q = query(
      collection(db, 'conversations', selectedConversation.id, 'messages'),
      orderBy('timestamp', 'asc')
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs: Message[] = snapshot.docs.map(
        (doc) =>
          ({
            id: doc.id,
            ...doc.data(),
            timestamp: doc.data().timestamp?.toDate() || new Date(),
          } as Message)
      );
      setMessages(msgs);

      // Charger les infos du destinataire pour la conversation sélectionnée
      const userId = (session.user as any).id;
      const recipientId = selectedConversation.participants.find((id) => id !== userId);
      if (recipientId) {
        fetchRecipient(recipientId).then(() => {
          setConversationLoading(false);
        });
      } else {
        // Cas "Soi-même"
        const selfUser: User = {
          id: userId,
          email: (session.user as any).email || '',
          role: Role.CANDIDATE,
          firstName: (session.user as any).firstName || '',
          lastName: (session.user as any).lastName || '',
          pseudo: (session.user as any).pseudo || '',
          bio: '',
          profilePictureUrl: (session.user as any).profilePictureUrl || '',
          privacySettings: {
            profileVisibility: PrivacyLevel.PUBLIC,
            messaging: PrivacyLevel.PUBLIC,
            searchVisibility: { pseudo: PrivacyLevel.PUBLIC, email: PrivacyLevel.PRIVATE, phone: PrivacyLevel.PRIVATE },
          },
          connections: [],
          verified: true,
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date()
        };
        setRecipientCache((prev) => ({ ...prev, [userId]: selfUser }));
        setConversationLoading(false);
      }
    }, (err) => {
      setError('Erreur lors du chargement des messages');
      console.error('[Messages] Erreur:', err);
      setConversationLoading(false);
    });

    return () => unsubscribe();
  }, [selectedConversation, session]);

  // Envoyer un message
  const sendMessage = async () => {
    if (!newMessage.trim() || !selectedConversation || !session) return;

    try {
      const userId = (session.user as any).id;
      const messagesRef = collection(db, 'conversations', selectedConversation.id, 'messages');
      await addDoc(messagesRef, {
        senderId: userId,
        content: newMessage,
        timestamp: Timestamp.fromDate(new Date()),
      });

      await updateDoc(doc(db, 'conversations', selectedConversation.id), {
        lastMessage: newMessage,
        lastMessageTimestamp: Timestamp.fromDate(new Date()),
      });

      setNewMessage('');
    } catch (err: any) {
      setError('Erreur lors de l\'envoi du message');
      console.error('[Messages] Erreur:', err);
    }
  };

  // Recherche d'utilisateurs (@pseudo ou tel:numero)
  const handleSearch = async (value: string) => {
    setSearchTerm(value);
    setSearchResults([]);
    if (value.length < 3) return;

    setSearchLoading(true);
    try {
      let q;
      if (value.startsWith('@')) {
        const pseudo = value.slice(1); // Enlever le @
        q = query(collection(db, 'users'), where('pseudo', '>=', pseudo), where('pseudo', '<=', pseudo + '\uf8ff'));
      } else if (value.startsWith('tel:')) {
        const phone = value.slice(4); // Enlever le tel:
        q = query(collection(db, 'users'), where('phoneNumber', '==', phone));
      } else {
        q = query(collection(db, 'users'), where('pseudo', '>=', value), where('pseudo', '<=', value + '\uf8ff'));
      }

      const snap = await getDocs(q);
      const results: User[] = snap.docs
        .map((d) => ({ id: d.id, ...d.data() } as User))
        .filter((user) => {
          if (value.startsWith('tel:')) {
            return user.privacySettings?.searchVisibility.phone === 'public';
          }
          return true;
        });
      setSearchResults(results);
    } catch (err: any) {
      setError('Erreur lors de la recherche');
      console.error('[Messages] Erreur:', err);
    } finally {
      setSearchLoading(false);
    }
  };

  // Sélectionner une suggestion
  const handleSelectUser = async (user: User) => {
    setSearchTerm('');
    setSearchResults([]);
    setRecipientCache((prev) => ({ ...prev, [user.id]: user }));
    setConversationLoading(true);

    const userId = (session?.user as any).id;
    const conversationId = [userId, user.id].sort().join('_');
    const convoRef = doc(db, 'conversations', conversationId);
    const convoDoc = await getDoc(convoRef);

    if (!convoDoc.exists()) {
      await setDoc(convoRef, {
        participants: [userId, user.id],
        lastMessage: '',
        lastMessageTimestamp: Timestamp.fromDate(new Date()),
      });
    }

    setSelectedConversation({
      id: conversationId,
      participants: [userId, user.id],
      lastMessage: convoDoc.data()?.lastMessage || '',
      lastMessageTimestamp: convoDoc.data()?.lastMessageTimestamp?.toDate() || new Date(),
    });
  };

  // Sélectionner une conversation existante
  const handleSelectConversation = async (convo: Conversation) => {
    setSelectedConversation(convo);
    setSearchTerm('');
    setSearchResults([]);
    setConversationLoading(true);
  };

  // Vérifier si la conversation est avec soi-même
  const isSelfConversation = (convo: Conversation) => {
    const userId = (session?.user as any).id;
    return convo.participants.length === 1 && convo.participants[0] === userId;
  };

  // Obtenir le nom d'affichage pour une conversation
  const getConversationDisplayName = (convo: Conversation) => {
    if (isSelfConversation(convo)) {
      return 'Soi-même';
    }
    const userId = (session?.user as any).id;
    const recipientId = convo.participants.find((id) => id !== userId);
    const recipient = recipientId ? recipientCache[recipientId] : null;
    if (recipient) {
      return recipient.privacySettings?.profileVisibility === 'public'
        ? `${recipient.firstName} ${recipient.lastName}`
        : recipient.pseudo;
    }
    return recipientId || 'Utilisateur';
  };

  // Obtenir la photo de profil pour une conversation
  const getConversationProfilePicture = (convo: Conversation) => {
    if (isSelfConversation(convo)) {
      return (session?.user as any).profilePictureUrl || '/profils/defaut/profilman1.jpg';
    }
    const userId = (session?.user as any).id;
    const recipientId = convo.participants.find((id) => id !== userId);
    const recipient = recipientId ? recipientCache[recipientId] : null;
    return recipient?.profilePictureUrl || '/profils/defaut/profilman1.jpg';
  };

  if (status === 'loading') {
    return (
      <section className="min-h-screen bg-gray-100 flex items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full"
        />
      </section>
    );
  }

  if (!session) {
    return null; // Redirection gérée dans useEffect
  }

  return (
    <section  className="min-h-screen w-full bg-gray-100 py-1">
      <div style={{width:'100%'}} className=" W-full  px-1">
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-4 p-4 bg-red-100 text-red-700 rounded-lg"
          >
            {error}
            <button
              onClick={() => setError(null)}
              className="ml-4 text-sm underline"
            >
              Fermer
            </button>
          </motion.div>
        )}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className=" mx-auto bg-white rounded-xl shadow-md flex h-[85vh]"
        >
          {/* Liste des conversations + recherche */}
          <div className="w-1/3 bg-gray-50 overflow-y-auto rounded-l-xl p-4 relative">
            <div className="relative">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => handleSearch(e.target.value)}
                placeholder="Rechercher (@pseudo ou tel:numero)"
                className="w-full p-2 mb-4 border rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {searchLoading && (
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                  className="absolute right-3 top-3 w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full"
                />
              )}
              <AnimatePresence>
                {searchResults.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="absolute z-10 w-full bg-white border rounded-lg shadow-lg mt-1 max-h-60 overflow-y-auto"
                  >
                    {searchResults.map((user) => (
                      <div
                        key={user.id}
                        onClick={() => handleSelectUser(user)}
                        className="p-3 cursor-pointer hover:bg-gray-100 flex items-center gap-2"
                      >
                        <div
                          className="w-8 h-8 rounded-full bg-cover bg-center"
                          style={{
                            backgroundImage: `url(${user.profilePictureUrl || '/profils/defaut/profilman1.jpg'})`,
                          }}
                        />
                        <div>
                          <p className="font-medium">{user.pseudo}</p>
                          <p className="text-xs text-gray-500">
                            {user.firstName} {user.lastName} • {user.role === Role.CANDIDATE ? 'Candidat' : 'Recruteur'}
                          </p>
                        </div>
                      </div>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <div className="font-semibold text-lg text-gray-700 mb-4">Messages</div>
            {conversations.length === 0 ? (
              <p className="text-gray-600">Aucune conversation pour le moment.</p>
            ) : (
              conversations.map((convo) => (
                <motion.div
                  key={convo.id}
                  whileHover={{ scale: 1.02 }}
                  onClick={() => handleSelectConversation(convo)}
                  className={`p-3 cursor-pointer rounded-lg mb-2 flex items-center gap-2 ${
                    selectedConversation?.id === convo.id ? 'bg-gray-200' : 'hover:bg-gray-100'
                  }`}
                >
                  <div
                    className="w-8 h-8 rounded-full bg-cover bg-center"
                    style={{
                      backgroundImage: `url(${getConversationProfilePicture(convo)})`,
                    }}
                  />
                  <div className="flex-1">
                    <p className="font-medium truncate">{getConversationDisplayName(convo)}</p>
                    <p className="text-sm text-gray-500 truncate">{previewMessage( convo.lastMessage,30)}</p>
                    <p className="text-xs text-gray-400">{convo.lastMessageTimestamp.toLocaleDateString('fr-FR')}</p>
                  </div>
                </motion.div>
              ))
            )}
          </div>

          {/* Zone de chat */}
          <div className="w-2/3 flex flex-col bg-gray-100 rounded-r-xl">
            {conversationLoading ? (
              <div className="flex-1 flex items-center justify-center">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                  className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full"
                />
              </div>
            ) : selectedConversation ? (
              <>
                {/* Header */}
                <div className="p-4 flex items-center gap-3 bg-white shadow-sm rounded-t-xl">
                  <div
                    className="w-10 h-10 rounded-full bg-cover bg-center"
                    style={{
                      backgroundImage: `url(${getConversationProfilePicture(selectedConversation)})`,
                    }}
                  />
                  <div>
                    <p className="font-semibold">{getConversationDisplayName(selectedConversation)}</p>
                    <p className="text-xs text-gray-500">
                      {isSelfConversation(selectedConversation)
                        ? 'Vous'
                        : recipientCache[selectedConversation.participants.find((id) => id !== (session.user as any).id) || '']?.role === Role.CANDIDATE
                        ? 'Candidat'
                        : 'Recruteur'}
                    </p>
                  </div>
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-4">
                  <AnimatePresence>
                    {messages.map((msg) => (
                      <motion.div
                        key={msg.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className={`mb-3 flex ${
                          msg.senderId === (session.user as any).id ? 'justify-end' : 'justify-start'
                        }`}
                      >
                        <div
                          className={`px-4 py-2 rounded-2xl shadow-sm max-w-xs break-words ${
                            msg.senderId === (session.user as any).id
                              ? 'bg-blue-600 text-white'
                              : 'bg-white text-gray-800'
                          }`}
                        >
                          <p>{msg.content}</p>
                          <span className="block text-xs mt-1 opacity-70 text-right">
                            {msg.timestamp.toLocaleTimeString('fr-FR', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                      </motion.div>
                    ))}
                    <div ref={messagesEndRef} />
                  </AnimatePresence>
                </div>

                {/* Input */}
                <div className="p-3 flex gap-2 bg-white rounded-b-xl">
                  <input
                    type="text"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
                    placeholder="Écrire un message"
                    className="flex-1 p-2 border rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={sendMessage}
                    className="bg-blue-600 text-white px-4 py-2 rounded-full hover:bg-blue-700"
                  >
                    <FaPaperPlane />
                  </motion.button>
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-gray-500">
                Sélectionnez ou recherchez un utilisateur pour commencer
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </section>
  );
}