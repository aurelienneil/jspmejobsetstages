import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaCreditCard, FaHistory, FaStar, FaPlus, FaTrash } from 'react-icons/fa';
import { auth, db } from '@/infrastructure/firebase/config';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import Link from 'next/link';

interface PaymentMethod {
  id: string;
  type: 'card' | 'paypal';
  lastFour: string;
  expiry: string;
}

interface Transaction {
  id: string;
  type: 'subscription' | 'points_purchase';
  amount: number;
  date: string;
}

interface PaymentSettingsData {
  points: number;
  paymentMethods: PaymentMethod[];
  transactions: Transaction[];
}

interface PaymentSettingsProps {
  userId: string;
}

export const PaymentSettings = ({ userId }: PaymentSettingsProps) => {
  const [settings, setSettings] = useState<PaymentSettingsData>({
    points: 0,
    paymentMethods: [],
    transactions: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAddPayment, setShowAddPayment] = useState(false);
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');

  // Mock data (à remplacer par Firestore)
  const mockPaymentMethods: PaymentMethod[] = [
    { id: 'pm1', type: 'card', lastFour: '1234', expiry: '12/26' },
    { id: 'pm2', type: 'paypal', lastFour: '5678', expiry: 'N/A' },
  ];
  const mockTransactions: Transaction[] = [
    { id: 'tx1', type: 'points_purchase', amount: 50, date: '2025-09-01' },
    { id: 'tx2', type: 'subscription', amount: 10, date: '2025-08-15' },
  ];

  // Charger les données de paiement
  useEffect(() => {
    const fetchPaymentSettings = async () => {
      if (!userId) {
        setError('Utilisateur non authentifié');
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        const paymentDoc = await getDoc(doc(db, 'users', userId, 'payment_settings', 'profile'));
        if (paymentDoc.exists()) {
          setSettings(paymentDoc.data() as PaymentSettingsData);
        } else {
          // Initialiser avec mock ou données par défaut
          setSettings({
            points: 0,
            paymentMethods: mockPaymentMethods,
            transactions: mockTransactions,
          });
        }
      } catch (err: any) {
        console.error('[PaymentSettings] Erreur lors du chargement:', err);
        setError(err.message || 'Erreur lors du chargement des paramètres de paiement');
      } finally {
        setLoading(false);
      }
    };

    fetchPaymentSettings();
  }, [userId]);

  // Ajouter une méthode de paiement (simulé)
  const addPaymentMethod = async () => {
    if (!cardNumber.trim() || !expiry.trim()) return;
    try {
      const newMethod: PaymentMethod = {
        id: `pm${Date.now()}`,
        type: 'card',
        lastFour: cardNumber.slice(-4),
        expiry,
      };
      const updatedMethods = [...settings.paymentMethods, newMethod];
      setSettings({ ...settings, paymentMethods: updatedMethods });
      await setDoc(doc(db, 'users', userId, 'payment_settings', 'profile'), {
        ...settings,
        paymentMethods: updatedMethods,
      }, { merge: true });
      setCardNumber('');
      setExpiry('');
      setShowAddPayment(false);
    } catch (err) {
      console.error('[PaymentSettings] Erreur lors de l’ajout:', err);
    }
  };

  // Supprimer une méthode de paiement (simulé)
  const removePaymentMethod = async (methodId: string) => {
    try {
      const updatedMethods = settings.paymentMethods.filter((method) => method.id !== methodId);
      setSettings({ ...settings, paymentMethods: updatedMethods });
      await setDoc(doc(db, 'users', userId, 'payment_settings', 'profile'), {
        ...settings,
        paymentMethods: updatedMethods,
      }, { merge: true });
    } catch (err) {
      console.error('[PaymentSettings] Erreur lors de la suppression:', err);
    }
  };

  if (loading) {
    return (
      <motion.div
            animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
        className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full mx-auto"
      />
    );
  }

  if (error) {
    return <p className="text-red-600 text-center">{error}</p>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.2 }}
      className="bg-white rounded-md shadow-lg p-6"
    >
      <h3 className="text-lg font-semibold text-blue-900 flex items-center gap-2 mb-4">
        <FaCreditCard /> Paiements, points et abonnements
      </h3>

      {/* Points */}
      <div className="mb-6">
        <h4 className="text-sm font-medium text-gray-800 flex items-center gap-2 mb-2">
          <FaStar className="w-4 h-4 text-yellow-500" /> Points accumulés
        </h4>
        <p className="text-sm text-gray-600">Vous avez <span className="font-medium">{settings.points}</span> points.</p>
        <p className="text-xs text-gray-500 italic">Fonctionnalité à venir : utilisez vos points pour des avantages premium.</p>
      </div>

      {/* Abonnements */}
      <div className="mb-6">
        <h4 className="text-sm font-medium text-gray-800 flex items-center gap-2 mb-2">
          <FaCreditCard /> Abonnements
        </h4>
        <p className="text-sm text-gray-600 mb-4">Gérez votre abonnement SuperGrok pour des quotas d’utilisation plus élevés.</p>
        <Link
          href="https://x.ai/grok"
          target="_blank"
          className="inline-block px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm"
        >
          Gérer l’abonnement SuperGrok
        </Link>
      </div>

      {/* Méthodes de paiement */}
      <div className="mb-6">
        <h4 className="text-sm font-medium text-gray-800 flex items-center gap-2 mb-2">
          <FaCreditCard /> Méthodes de paiement
        </h4>
        {settings.paymentMethods.length === 0 ? (
          <p className="text-sm text-gray-600">Aucune méthode de paiement enregistrée.</p>
        ) : (
          <ul className="space-y-2">
            {settings.paymentMethods.map((method) => (
              <motion.li
                key={method.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className="flex items-center justify-between p-2 bg-gray-50 rounded-md"
              >
                <span className="text-sm text-gray-800">
                  {method.type === 'card' ? 'Carte' : 'PayPal'} **** {method.lastFour} (Exp. {method.expiry})
                </span>
                <button
                  onClick={() => removePaymentMethod(method.id)}
                  className="p-1 text-red-600 hover:text-red-700"
                >
                  <FaTrash className="w-4 h-4" />
                </button>
              </motion.li>
            ))}
          </ul>
        )}
        <button
          onClick={() => setShowAddPayment(!showAddPayment)}
          className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm"
        >
          <FaPlus className="w-4 h-4" />
          Ajouter une méthode
        </button>
        <AnimatePresence>
          {showAddPayment && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3 }}
              className="mt-4 p-4 bg-gray-50 rounded-md"
            >
              <input
                type="text"
                value={cardNumber}
                onChange={(e) => setCardNumber(e.target.value)}
                placeholder="Numéro de carte"
                className="w-full px-3 py-2 border border-gray-300 rounded-md mb-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500 text-sm"
              />
              <input
                type="text"
                value={expiry}
                onChange={(e) => setExpiry(e.target.value)}
                placeholder="MM/AA"
                className="w-full px-3 py-2 border border-gray-300 rounded-md mb-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500 text-sm"
              />
              <div className="flex gap-2">
                <button
                  onClick={addPaymentMethod}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm"
                >
                  Ajouter
                </button>
                <button
                  onClick={() => setShowAddPayment(false)}
                  className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 text-sm"
                >
                  Annuler
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Historique des transactions */}
      <div>
        <h4 className="text-sm font-medium text-gray-800 flex items-center gap-2 mb-2">
          <FaHistory /> Historique des transactions
        </h4>
        {settings.transactions.length === 0 ? (
          <p className="text-sm text-gray-600">Aucune transaction enregistrée.</p>
        ) : (
          <ul className="space-y-2">
            {settings.transactions.map((transaction) => (
              <motion.li
                key={transaction.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className="p-2 bg-gray-50 rounded-md text-sm text-gray-800"
              >
                {transaction.type === 'subscription' ? 'Abonnement' : 'Achat de points'} : {transaction.amount}€ - {transaction.date}
              </motion.li>
            ))}
          </ul>
        )}
      </div>
    </motion.div>
  );
};

export default PaymentSettings;