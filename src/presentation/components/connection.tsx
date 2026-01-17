'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { FaUserPlus, FaCheck, FaTimes } from 'react-icons/fa';
import { useSession } from 'next-auth/react';
import { useAlert } from './AlertProvider';

interface Connection {
  id: string;
  requesterId: string;
  recipientId: string;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED';
  createdAt: Date;
  updatedAt: Date;
}

export const Connections = () => {
  const { data: session } = useSession();
  const [connections, setConnections] = useState<Connection[]>([]);
  const [loading, setLoading] = useState(false);
  const { showAlert } = useAlert();

  const fetchConnections = async (status?: 'PENDING' | 'ACCEPTED' | 'REJECTED') => {
    if (!session) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/connections${status ? `?status=${status}` : ''}`);
      const data = await res.json();
      if (data.error) {
        showAlert(data.error,"error");
      } else {
        setConnections(data.connections);
      }
    } catch (error) {
      showAlert('Erreur lors du chargement des connexions',"error");
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (connectionId: string, action: 'accept' | 'reject') => {
    if (!session) return;
    try {
      const res = await fetch(`/api/connections/${connectionId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (data.error) {
        showAlert(data.error,"error");
      } else {
        showAlert(data.message,"success");
        fetchConnections();
      }
    } catch (error) {
      showAlert('Erreur lors du traitement de la connexion',"error");
    }
  };

  const handleDelete = async (connectionId: string) => {
    if (!session) return;
    try {
      const res = await fetch(`/api/connections/${connectionId}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (data.error) {
        showAlert(data.error,"error");
      } else {
        showAlert(data.message,"success");
        fetchConnections();
      }
    } catch (error) {
     showAlert('Erreur lors de la suppression de la connexion',"error");
    }
  };

  useEffect(() => {
    fetchConnections('PENDING');
  }, [session]);

  if (!session) {
    return <div className="text-center py-8">Veuillez vous connecter pour voir vos connexions.</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="container mx-auto px-4 py-8"
    >
      <h3 className="text-lg font-semibold text-blue-900 flex items-center gap-2 mb-4">
        <FaUserPlus /> Mes Connexions
      </h3>
      <div className="flex gap-4 mb-6">
        <button
          onClick={() => fetchConnections('PENDING')}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
        >
          En attente
        </button>
        <button
          onClick={() => fetchConnections('ACCEPTED')}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
        >
          Validées
        </button>
      </div>
      {loading && (
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          className="w-6 h-6 border-4 border-blue-600 border-t-transparent rounded-full mx-auto"
        />
      )}
      <div className="space-y-4">
        {connections.length === 0 && !loading && (
          <p className="text-gray-600">Aucune connexion trouvée.</p>
        )}
        {connections.map((connection) => (
          <motion.div
            key={connection.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center justify-between p-4 bg-white rounded-md shadow"
          >
            <div>
              <p className="font-medium">
                {connection.requesterId === (session.user as any).id
                  ? `Demande envoyée à ${connection.recipientId}`
                  : `Demande reçue de ${connection.requesterId}`}
              </p>
              <p className="text-sm text-gray-600">
                Statut : {connection.status === 'PENDING' ? 'En attente' : connection.status === 'ACCEPTED' ? 'Validée' : 'Rejetée'}
              </p>
            </div>
            {connection.status === 'PENDING' && connection.recipientId === (session.user as any).id && (
              <div className="flex gap-2">
                <button
                  onClick={() => handleAction(connection.id, 'accept')}
                  className="p-2 bg-green-600 text-white rounded-full hover:bg-green-700"
                  aria-label="Accepter la connexion"
                >
                  <FaCheck />
                </button>
                <button
                  onClick={() => handleAction(connection.id, 'reject')}
                  className="p-2 bg-red-600 text-white rounded-full hover:bg-red-700"
                  aria-label="Rejeter la connexion"
                >
                  <FaTimes />
                </button>
              </div>
            )}
            {connection.status === 'ACCEPTED' && (
              <button
                onClick={() => handleDelete(connection.id)}
                className="p-2 bg-red-600 text-white rounded-full hover:bg-red-700"
                aria-label="Supprimer la connexion"
              >
                <FaTimes />
              </button>
            )}
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
};