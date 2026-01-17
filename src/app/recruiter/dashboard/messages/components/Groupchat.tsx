'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { motion, AnimatePresence } from 'framer-motion';
import { db, storage } from '@/infrastructure/firebase/config';
import { collection, addDoc, updateDoc, doc, onSnapshot, arrayUnion } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { FaFlag, FaLock, FaEllipsisV, FaEnvelopeOpenText } from 'react-icons/fa';
import { Message, User } from '@/domain/entities/User';
import { blockUserUseCase, reportMessageUseCase, blockGroupUseCase } from '../groups/GroupPage';

interface GroupChatProps {
  groupId: string;
  groupName: string;
  onViewMembers: () => void;
  user: User;
  setUser: React.Dispatch<React.SetStateAction<User | null>>;
}

export default function GroupChat({ groupId, groupName, onViewMembers, user, setUser }: GroupChatProps) {
  const { data: session } = useSession();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [selectedMessageId, setSelectedMessageId] = useState<string | null>(null);
  const userId = (session?.user as any).id;

  useEffect(() => {
    if (!groupId || !userId) return;

    const messagesRef = collection(db, `groups/${groupId}/messages`);
    const unsubscribe = onSnapshot(messagesRef, (snapshot) => {
      const messagesData = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Message[];
      setMessages(messagesData.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime()));
    });

    return unsubscribe;
  }, [groupId, userId]);

  const handleSend = async () => {
    if (!input.trim() && !file || !userId) return;
    let fileUrl = '';
    if (file) {
      const storageRef = ref(storage, `groups/${groupId}/files/${file.name}`);
      await uploadBytes(storageRef, file);
      fileUrl = await getDownloadURL(storageRef);
      await addDoc(collection(db, `users/${userId}/files`), {
        url: fileUrl,
        groupId,
        timestamp: new Date(),
      });
    }
    await addDoc(collection(db, `groups/${groupId}/messages`), {
      text: input,
      senderId: userId,
      timestamp: new Date(),
      isRead: false,
      fileUrl,
    });
    await updateDoc(doc(db, 'users', userId), {
      activityLogs: arrayUnion({ action: 'sent_group_message', targetId: groupId, timestamp: new Date() }),
    });
    setInput('');
    setFile(null);
  };

  const handleReportMessage = async (messageId: string) => {
    await reportMessageUseCase(groupId, messageId);
    setSelectedMessageId(null);
  };

  const handleBlockUser = async (blockedUserId: string) => {
    if (confirm('Si vous bloquez cette personne, vous n’aurez plus d’interactions avec elle.')) {
      await blockUserUseCase(user.id, blockedUserId);
      setUser({ ...user, blockedUsers: [...(user.blockedUsers || []), blockedUserId] });
      setSelectedMessageId(null);
    }
  };

  const handleBlockGroup = async () => {
    if (confirm('Si vous bloquez ce groupe, vous n’aurez plus d’interactions avec lui.')) {
      await blockGroupUseCase(user.id, groupId);
      setUser({ ...user, blockedGroups: [...(user.blockedGroups || []), groupId] });
      setTimeout(() => window.dispatchEvent(new Event('closeGroupChat')), 0);
    }
  };

  const handleSaveFile = (fileUrl: string) => {
    const link = document.createElement('a');
    link.href = fileUrl;
    link.download = fileUrl.split('/').pop() || 'file';
    link.click();
  };

  const formatTime = (timestamp: Date) => {
    return timestamp.toLocaleString('fr-FR', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' });
  };

  const toggleMenu = (messageId: string) => {
    setSelectedMessageId(selectedMessageId === messageId ? null : messageId);
  };

  if (!userId) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="bg-white rounded-md shadow-md p-4"
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-medium text-gray-800">{groupName}</h3>
        <div className="flex gap-2">
          <button
            onClick={onViewMembers}
            className="px-2 py-1 bg-indigo-600 text-white text-xs rounded-md hover:bg-indigo-700"
          >
            Membres
          </button>
          <button
            onClick={handleBlockGroup}
            className="px-2 py-1 bg-red-600 text-white text-xs rounded-md hover:bg-red-700"
          >
            Bloquer le groupe
          </button>
        </div>
      </div>
      <div className="h-64 overflow-y-auto bg-gray-50 p-4 rounded-md mb-4">
        <AnimatePresence>
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className={`mb-2 relative ${msg.senderId === userId ? 'text-right' : 'text-left'}`}
            >
              <p className={`inline-block px-4 py-2 rounded-md ${msg.senderId === userId ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-800'}`}>
                {msg.text}
                {msg.fileUrl && <img src={msg.fileUrl} alt="Fichier" className="mt-2 max-w-xs" />}
              </p>
              <p className="text-xs text-gray-500 mt-1">{formatTime(msg.timestamp)}</p>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  toggleMenu(msg.id!);
                }}
                className="absolute top-0 right-0 text-gray-500 hover:text-blue-600 text-xs"
              >
                <FaEllipsisV />
              </button>
              <AnimatePresence>
                {selectedMessageId === msg.id && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.2 }}
                    className="absolute right-0 top-8 bg-white rounded-md shadow-md p-2 z-10"
                  >
                    <button
                      onClick={() => handleReportMessage(msg.id!)}
                      className="block w-full text-left px-2 py-1 text-sm text-gray-800 hover:bg-gray-100"
                    >
                      <FaFlag className="inline w-3 h-3 mr-1" /> Signaler
                    </button>
                    {msg.senderId !== userId && (
                      <button
                        onClick={() => handleBlockUser(msg.senderId)}
                        className="block w-full text-left px-2 py-1 text-sm text-gray-800 hover:bg-gray-100"
                      >
                        <FaLock className="inline w-3 h-3 mr-1" /> Bloquer l'utilisateur
                      </button>
                    )}
                    {msg.fileUrl && (
                      <button
                        onClick={() => handleSaveFile(msg.fileUrl!)}
                        className="block w-full text-left px-2 py-1 text-sm text-gray-800 hover:bg-gray-100"
                      >
                        Enregistrer le fichier
                      </button>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      <div className="flex">
        <input
          type="file"
          accept="image/*"
          onChange={(e) => setFile(e.target.files?.[0] || null)}
          className="hidden"
          id="fileInput"
        />
        <label htmlFor="fileInput" className="px-4 py-2 bg-gray-600 text-white rounded-l-md hover:bg-gray-700 cursor-pointer">
          <FaEnvelopeOpenText />
        </label>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="flex-1 px-3 py-2 border border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
          placeholder="Écrivez votre message ou joignez un fichier..."
        />
        <button
          onClick={handleSend}
          className="px-4 py-2 bg-blue-600 text-white rounded-r-md hover:bg-blue-700"
        >
          Envoyer
        </button>
      </div>
    </motion.div>
  );
}