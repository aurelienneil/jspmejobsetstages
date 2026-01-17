import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '@/infrastructure/firebase/config';
import { FaCalendarAlt } from 'react-icons/fa';

interface LeisureInteraction {
  id: string;
  type: 'event' | 'group';
  message: string;
  date: { seconds: number };
}

interface LeisureInteractionsProps {
  userId: string;
}

const LeisureInteractions = ({ userId }: LeisureInteractionsProps) => {
  const [interactions, setInteractions] = useState<LeisureInteraction[]>([]);
  const [loading, setLoading] = useState(true);

  // Mock data (à remplacer par Firestore)
  const mockInteractions: LeisureInteraction[] = [
    { id: '1', type: 'event', message: 'Participez à l’événement culturel "Festival d’été".', date: { seconds: Date.now() / 1000 } },
    { id: '2', type: 'group', message: 'Vous avez rejoint le groupe "Amateurs de musique".', date: { seconds: Date.now() / 1000 - 3600 } },
  ];

  useEffect(() => {
    const fetchLeisureInteractions = async () => {
      setLoading(true);
      try {
        const interactionsSnapshot = await getDocs(collection(db, `users/${userId}/leisureInteractions`));
        const interactionsData = interactionsSnapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        })) as LeisureInteraction[];
        setInteractions(interactionsData.length ? interactionsData : mockInteractions);
      } catch (err) {
        console.error('[LeisureInteractions] Erreur:', err);
        setInteractions(mockInteractions);
      } finally {
        setLoading(false);
      }
    };

    fetchLeisureInteractions();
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
        </motion.li>
      ))}
    </motion.ul>
  );
};

export default LeisureInteractions;