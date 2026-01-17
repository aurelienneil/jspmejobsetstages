import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '@/infrastructure/firebase/config';
import { FaUserCheck } from 'react-icons/fa';
import Link from 'next/link';

interface Interaction {
  id: string;
  type: 'profile_view' | 'bonus_received' | 'message' | 'event';
  message: string;
  enterpriseId: string;
  date: { seconds: number };
}

interface InteractionListProps {
  userId: string;
}

const InteractionList = ({ userId }: InteractionListProps) => {
  const [interactions, setInteractions] = useState<Interaction[]>([]);
  const [loading, setLoading] = useState(true);

  // Mock data (à remplacer par Firestore)
  const mockInteractions: Interaction[] = [
    { id: '1', type: 'profile_view', message: 'Entreprise A a visité votre profil.', enterpriseId: 'ent1', date: { seconds: Date.now() / 1000 } },
    { id: '2', type: 'bonus_received', message: 'Vous avez reçu 10 points bonus.', enterpriseId: 'ent2', date: { seconds: Date.now() / 1000 - 3600 } },
    { id: '3', type: 'event', message: 'Événement "Salon emploi" organisé par Entreprise B.', enterpriseId: 'ent3', date: { seconds: Date.now() / 1000 - 7200 } },
  ];

  useEffect(() => {
    const fetchInteractions = async () => {
      setLoading(true);
      try {
        const interactionsSnapshot = await getDocs(collection(db, `users/${userId}/interactions`));
        const interactionsData = interactionsSnapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        })) as Interaction[];
        setInteractions(interactionsData.length ? interactionsData : mockInteractions);
      } catch (err) {
        console.error('[InteractionList] Erreur:', err);
        setInteractions(mockInteractions);
      } finally {
        setLoading(false);
      }
    };

    fetchInteractions();
  }, [userId]);

  if (loading) {
    return (
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
        className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full mx-auto"
      />
    );
  }

  return (
    <motion.ul className="space-y-4">
      {interactions.map((interaction) => (
        <motion.li
          key={interaction.id}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="p-4 rounded-md shadow-sm border border-gray-200 bg-white"
        >
          <p className="text-sm text-gray-800">{interaction.message}</p>
          <p className="text-xs text-gray-500 mt-1">
            {new Date(interaction.date.seconds * 1000).toLocaleString('fr-FR')}
          </p>
          {interaction.type === 'profile_view' && (
            <Link
              href={`/dashboard/enterprises/${interaction.enterpriseId}`}
              className="mt-2 inline-block px-3 py-1 bg-blue-600 text-white text-xs rounded-md hover:bg-blue-700"
            >
              Voir l’entreprise
            </Link>
          )}
        </motion.li>
      ))}
    </motion.ul>
  );
};

export default InteractionList;