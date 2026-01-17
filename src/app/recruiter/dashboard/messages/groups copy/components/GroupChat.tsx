'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { auth, db, storage } from '@/infrastructure/firebase/config';
import { collection, onSnapshot, addDoc, updateDoc, doc, arrayUnion, Timestamp } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import {
  FaPaperclip,
  FaEllipsisV,
  FaUsers,
  FaPaperPlane,
} from 'react-icons/fa';
import { reportMessageUseCase, blockUserUseCase, blockGroupUseCase } from '../grouPpage';
import { Message, User } from '@/domain/entities/User';

interface GroupChatProps {
  groupId: string;
  groupName: string;
  onViewMembers: () => void;
  user: User;
  setUser: React.Dispatch<React.SetStateAction<User | null>>;
}

const GroupChat = ({ groupId, groupName, onViewMembers, user, setUser }: GroupChatProps) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [showMenu, setShowMenu] = useState<string | null | undefined>(null);

  const userId = auth.currentUser?.uid;

  // ✅ Convertir timestamp Firestore → Date
  const parseTimestamp = (ts: any): Date => {
    if (!ts) return new Date();
    if (ts instanceof Date) return ts;
    if (ts instanceof Timestamp) return ts.toDate();
    if (ts.seconds) return new Date(ts.seconds * 1000);
    return new Date();
  };

  useEffect(() => {
    if (!groupId || !userId) return;

    const messagesRef = collection(db, `groups/${groupId}/messages`);
    const unsubscribe = onSnapshot(messagesRef, (snapshot) => {
      const messagesData = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ...data,
          timestamp: parseTimestamp(data.timestamp),
        } as Message;
      });
      setMessages(messagesData.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime()));
    });

    return unsubscribe;
  }, [groupId, userId]);

  const handleSend = async () => {
    if ((!input.trim() && !file) || !userId) return;

    let fileUrl = '';
    if (file) {
      const storageRef = ref(storage, `groups/${groupId}/files/${Date.now()}-${file.name}`);
      await uploadBytes(storageRef, file);
      fileUrl = await getDownloadURL(storageRef);

      await addDoc(collection(db, `users/${userId}/files`), {
        url: fileUrl,
        groupId,
        timestamp: new Date(),
      });
    }

    await addDoc(collection(db, `groups/${groupId}/messages`), {
      text: input.trim(),
      senderId: userId,
      timestamp: new Date(),
      isRead: false,
      fileUrl,
    });

    await updateDoc(doc(db, 'users', userId), {
      activityLogs: arrayUnion({
        action: 'sent_group_message',
        targetId: groupId,
        timestamp: new Date(),
      }),
    });

    setInput('');
    setFile(null);
  };

  // ⏰ Formatage façon Messenger
  const formatTime = (date: Date) => {
    const now = new Date();
    const isToday = date.toDateString() === now.toDateString();
    const yesterday = new Date();
    yesterday.setDate(now.getDate() - 1);

    if (isToday) {
      return date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    } else if (date.toDateString() === yesterday.toDateString()) {
      return `Hier, ${date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`;
    }
    return date.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  };
  const handleReportMessage = async (messageId: string) => {
    await reportMessageUseCase(groupId, messageId);
    setShowMenu(null);
  };

  const handleBlockUser = async (blockedUserId: string) => {
    if (confirm("Bloquer cet utilisateur ?")) {
      await blockUserUseCase(user.id, blockedUserId);
      setUser({ ...user, blockedUsers: [...(user.blockedUsers || []), blockedUserId] });
      setShowMenu(null);
    }
  };

  const handleBlockGroup = async () => {
    if (confirm("Bloquer ce groupe ?")) {
      await blockGroupUseCase(user.id, groupId);
      setUser({ ...user, blockedGroups: [...(user.blockedGroups || []), groupId] });
      setTimeout(() => window.dispatchEvent(new Event("closeGroupChat")), 0);
    }
  };

  return (
    <div className="fixed inset-0 flex flex-col bg-gradient-to-br from-blue-50 to-indigo-100 backdrop-blur-xl">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 bg-white/80 backdrop-blur-md shadow-md">
        <button
          onClick={onViewMembers}
          className="text-lg font-semibold flex items-center gap-2 text-blue-900 hover:text-indigo-600"
        >
          <FaUsers className="w-5 h-5" />
          {groupName}
        </button>
        <button
          onClick={handleBlockGroup}
          className="px-3 py-1 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700"
        >
          Bloquer
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3">
        <AnimatePresence>
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className={`relative max-w-xs md:max-w-md lg:max-w-lg ${
                msg.senderId === userId ? 'ml-auto text-right' : 'mr-auto text-left'
              }`}
            >
              <div
                className={`p-3 rounded-2xl shadow-md backdrop-blur-md ${
                  msg.senderId === userId
                    ? 'bg-blue-600 text-white rounded-br-none'
                    : 'bg-white/80 text-gray-800 rounded-bl-none'
                }`}
              >
                {msg.text && <p>{msg.text}</p>}
                {msg.fileUrl && (
                  <a
                    href={msg.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block mt-2 text-xs text-indigo-300 underline hover:text-indigo-100"
                  >
                    📎 Fichier
                  </a>
                )}
                <span className="block mt-1 text-[10px] opacity-70">{formatTime(msg.timestamp)}</span>
              </div>

              {/* Bouton menu */}
              <button
                onClick={() => setShowMenu(showMenu === msg.id ? null : msg.id)}
                className="absolute top-0 -right-6 text-gray-500 hover:text-blue-600"
              >
                <FaEllipsisV />
              </button>

              {/* Menu d’actions */}
              <AnimatePresence>
                {showMenu === msg.id && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    transition={{ duration: 0.2 }}
                    className="absolute top-6 right-0 bg-white/90 backdrop-blur-md rounded-lg shadow-lg p-2 z-20 space-y-1"
                  >
                    <button
                      onClick={() => handleReportMessage(msg.id!)}
                      className="block w-full text-left px-2 py-1 text-sm hover:bg-gray-100 rounded"
                    >
                      🚩 Signaler
                    </button>
                    {msg.senderId !== userId && (
                      <button
                        onClick={() => handleBlockUser(msg.senderId)}
                        className="block w-full text-left px-2 py-1 text-sm hover:bg-gray-100 rounded"
                      >
                        🔒 Bloquer
                      </button>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Input */}
      <div className="flex items-center gap-2 px-6 py-4 bg-white/80 backdrop-blur-md shadow-inner">
        <input
          type="file"
          accept="*/*"
          onChange={(e) => setFile(e.target.files?.[0] || null)}
          className="hidden"
          id="fileInput"
        />
        <label
          htmlFor="fileInput"
          className="cursor-pointer p-2 bg-gray-200 hover:bg-gray-300 rounded-full"
        >
          <FaPaperclip />
        </label>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Écrivez un message..."
          className="flex-1 px-4 py-2 rounded-full border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <button
          onClick={handleSend}
          className="p-2 bg-blue-600 text-white rounded-full hover:bg-blue-700"
        >
          <FaPaperPlane />
        </button>
      </div>
    </div>
  );
};

export default GroupChat;
