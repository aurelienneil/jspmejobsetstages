'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { auth, db } from '@/infrastructure/firebase/config';
import { doc, getDoc } from 'firebase/firestore';
import { FaEnvelope, FaSms, FaHeadset, FaRobot, FaUserTie } from 'react-icons/fa';
import { User } from '@/domain/entities/User';
import Link from 'next/link';

const EmailSupport = () => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="bg-white rounded-md shadow-lg p-6 mb-6"
    >
      <h3 className="text-lg font-semibold text-indigo-600 flex items-center gap-2 mb-4">
        <FaEnvelope /> Support par email
      </h3>
      <p className="text-gray-600 mb-4">Envoyez-nous un email pour toute question.</p>
      <a href="mailto:support@jobstagesetudiant.com" className="inline-block px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700">
        Envoyer un email
      </a>
    </motion.div>
  );
};

const ChatSupport = () => {
  const [messages, setMessages] = useState<{ text: string; sender: 'user' | 'assistant' }[]>([]);
  const [input, setInput] = useState('');
  const [isAI, setIsAI] = useState<boolean>(Math.random() > 0.5); // Choix aléatoire entre IA et humain

  const handleSend = () => {
    if (!input.trim()) return;
    setMessages([...messages, { text: input, sender: 'user' }]);
    setInput('');
    // Simulation réponse (à remplacer par Firebase Realtime Database ou Cloud Functions pour IA/humain)
    setTimeout(() => {
      setMessages((prev) => [...prev, { text: `Réponse du ${isAI ? 'IA' : 'assistant'}: Merci pour votre message!`, sender: 'assistant' }]);
    }, 1000);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.2 }}
      className="bg-white rounded-md shadow-lg p-6 mb-6"
    >
      <h3 className="text-lg font-semibold text-indigo-600 flex items-center gap-2 mb-4">
        <FaSms /> Chat en direct {isAI ? 'avec IA' : 'avec assistant'}
      </h3>
      <div className="h-64 overflow-y-auto bg-gray-50 p-4 rounded-md mb-4">
        <AnimatePresence>
          {messages.map((msg, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
              className={`mb-2 ${msg.sender === 'user' ? 'text-right' : 'text-left'}`}
            >
              <p className={`inline-block px-4 py-2 rounded-md ${msg.sender === 'user' ? 'bg-indigo-600 text-white' : 'bg-gray-200 text-gray-800'}`}>
                {msg.text}
              </p>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      <div className="flex">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="flex-1 px-3 py-2 border border-gray-300 rounded-l-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
          placeholder="Écrivez votre message..."
        />
        <button
          onClick={handleSend}
          className="px-4 py-2 bg-indigo-600 text-white rounded-r-md hover:bg-indigo-700"
        >
          Envoyer
        </button>
      </div>
      <p className="text-xs text-gray-500 mt-2 flex items-center gap-1">
        Vous discutez avec {isAI ? <FaRobot /> : <FaUserTie />} {isAI ? 'IA' : 'Assistant humain'}
      </p>
    </motion.div>
  );
};

const OtherSupport = () => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.4 }}
      className="bg-white rounded-md shadow-lg p-6"
    >
      <h3 className="text-lg font-semibold text-indigo-600 flex items-center gap-2 mb-4">
        <FaHeadset /> Autres supports
      </h3>
      <p className="text-gray-600 mb-4">FAQ, tutoriels, ou appel téléphonique.</p>
      <Link href="/faq" className="inline-block px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700">
        Accéder à la FAQ
      </Link>
    </motion.div>
  );
};

export default function SupportPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchUser = async () => {
      setLoading(true);
      try {
        if (!auth.currentUser) {
          router.push('/auth/login?redirect=/dashboard/support');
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
        console.error('[SupportPage] Erreur lors du chargement:', err);
        setError(err.message || 'Erreur lors du chargement du profil');
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, [router]);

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
          <FaHeadset className="w-6 h-6" />
          Support
        </h2>

        <ChatSupport />
        <EmailSupport />
        <OtherSupport />
      </div>
    </div>
  );
}