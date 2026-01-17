'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { fetchOutil } from '@/domain/utilities/outilsServices';
import { motion, AnimatePresence } from 'framer-motion';
import { Loader2, AlertCircle, ArrowLeft } from 'lucide-react';

// Types pour Outil
interface Outil {
  title: string;
  description?: string;
  configurations?: {
    questionnaires?: string[]; // IDs des questionnaires
    visibility: string[];
    isPaid: boolean;
    allowPublicLink: boolean;
    allowPrivateLink: boolean;
  };
  createdAt?: { seconds: number };
}

const OutilView: React.FC = () => {
  const router = useRouter();
  const { id } = useParams();
  const [outil, setOutil] = useState<Outil | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadOutil = async () => {
      if (!id) return;
      setLoading(true);
      setError(null);
      try {
        const data = await fetchOutil(id as string);
        setOutil(data);
      } catch (err) {
        setError('Impossible de charger l\'outil.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    loadOutil();
  }, [id]);

  const handleBack = () => {
    router.back();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-indigo-50 p-4 md:p-8">
      <div className="max-w-4xl mx-auto bg-white rounded-2xl shadow-xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 bg-indigo-600 text-white">
          <h1 className="text-2xl font-bold">Visualisation de l'Outil</h1>
          <button
            onClick={handleBack}
            className="flex items-center gap-2 px-4 py-2 bg-white text-indigo-600 rounded-lg hover:bg-gray-100 transition-colors shadow-md"
          >
            <ArrowLeft className="w-5 h-5" /> Retour
          </button>
        </div>

        {/* Contenu */}
        <div className="p-6 space-y-6">
          <AnimatePresence>
            {loading ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center justify-center py-16"
              >
                <Loader2 className="w-12 h-12 text-indigo-600 animate-spin" />
                <p className="mt-4 text-gray-600">Chargement de l'outil...</p>
              </motion.div>
            ) : error ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center justify-center py-16 text-red-600"
              >
                <AlertCircle className="w-12 h-12" />
                <p className="mt-4">{error}</p>
              </motion.div>
            ) : outil ? (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                <div>
                  <h2 className="text-xl font-semibold text-gray-800">Titre</h2>
                  <p className="text-gray-600 mt-2">{outil.title}</p>
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-gray-800">Description</h2>
                  <p className="text-gray-600 mt-2">{outil.description || 'Aucune description'}</p>
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-gray-800">Questionnaires associés</h2>
                  {outil.configurations?.questionnaires?.length ? (
                    <ul className="list-disc pl-6 mt-2 space-y-1 text-gray-600">
                      {outil.configurations.questionnaires.map((qId, index) => (
                        <li key={index}>Questionnaire ID: {qId}</li> // À remplacer par titres si fetch des questionnaires
                      ))}
                    </ul>
                  ) : (
                    <p className="text-gray-500 mt-2">Aucun questionnaire associé</p>
                  )}
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-gray-800">Configuration</h2>
                  <ul className="space-y-2 mt-2 text-gray-600">
                    <li><strong>Visibilité :</strong> {outil.configurations?.visibility?.join(', ') || 'Aucune'}</li>
                    <li><strong>Payant :</strong> {outil.configurations?.isPaid ? 'Oui' : 'Non'}</li>
                    <li><strong>Lien public :</strong> {outil.configurations?.allowPublicLink ? 'Autorisé' : 'Non autorisé'}</li>
                    <li><strong>Lien privé :</strong> {outil.configurations?.allowPrivateLink ? 'Autorisé' : 'Non autorisé'}</li>
                  </ul>
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-gray-800">Date de création</h2>
                  <p className="text-gray-600 mt-2">
                    {outil.createdAt ? new Date(outil.createdAt.seconds * 1000).toLocaleString() : 'N/A'}
                  </p>
                </div>
              </motion.div>
            ) : (
              <p className="text-center text-gray-500 py-16">Aucun outil trouvé.</p>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default OutilView;