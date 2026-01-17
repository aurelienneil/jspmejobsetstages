import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '@/infrastructure/firebase/config';
import { FaCalendarAlt } from 'react-icons/fa';

interface FollowedEnterprise {
  id: string;
  name: string;
  events: { id: string; title: string; date: string }[];
}

interface FollowedEnterprisesProps {
  userId: string;
}

const FollowedEnterprises = ({ userId }: FollowedEnterprisesProps) => {
  const [enterprises, setEnterprises] = useState<FollowedEnterprise[]>([]);
  const [selectedEnterprise, setSelectedEnterprise] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Mock data (à remplacer par Firestore)
  const mockEnterprises: FollowedEnterprise[] = [
    { id: 'ent1', name: 'Entreprise A', events: [{ id: 'ev1', title: 'Webinar Tech', date: '2025-09-15' }] },
    { id: 'ent2', name: 'Entreprise B', events: [{ id: 'ev2', title: 'Salon emploi', date: '2025-09-20' }] },
  ];

  useEffect(() => {
    const fetchEnterprises = async () => {
      setLoading(true);
      try {
        const enterprisesSnapshot = await getDocs(collection(db, `users/${userId}/followedEnterprises`));
        const enterprisesData = enterprisesSnapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        })) as FollowedEnterprise[];
        setEnterprises(enterprisesData.length ? enterprisesData : mockEnterprises);
      } catch (err) {
        console.error('[FollowedEnterprises] Erreur:', err);
        setEnterprises(mockEnterprises);
      } finally {
        setLoading(false);
      }
    };

    fetchEnterprises();
  }, [userId]);

  const toggleEnterprise = (enterpriseId: string) => {
    setSelectedEnterprise(selectedEnterprise === enterpriseId ? null : enterpriseId);
  };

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
      {enterprises.map((enterprise) => (
        <motion.li
          key={enterprise.id}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="p-4 rounded-md shadow-sm border border-gray-200 bg-white"
        >
          <button onClick={() => toggleEnterprise(enterprise.id)} className="w-full text-left">
            <p className="text-sm font-medium text-gray-800">{enterprise.name}</p>
          </button>
          <AnimatePresence>
            {selectedEnterprise === enterprise.id && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="mt-2 text-sm text-gray-700"
              >
                <h4 className="text-xs font-medium text-gray-600 mb-2">Événements</h4>
                <ul className="space-y-2">
                  {enterprise.events.map((event) => (
                    <li key={event.id} className="flex items-center gap-2 text-xs">
                      <FaCalendarAlt className="w-4 h-4 text-blue-600" />
                      {event.title} - {event.date}
                    </li>
                  ))}
                </ul>
                <p className="text-xs text-gray-500 italic mt-2">Interactions récentes avec cette entreprise.</p>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.li>
      ))}
    </motion.ul>
  );
};

export default FollowedEnterprises;