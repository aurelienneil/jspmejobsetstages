'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';

import { Loader2, AlertCircle, ArrowLeft } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Section } from '@/presentation/components/FormBuilder/types'; // Assurez-vous d'importer les types nécessaires
import RenderSummaryPreview from '@/presentation/components/FormBuilder/components/renderSummaryPreview';
import { fetchQuestionnaire } from '@/domain/utilities/questionnaireService';

interface QuestionnaireData {
  sections: Section[];
  title: string;
}

const QuestionnaireView: React.FC = () => {
  const router = useRouter();
  const { id } = useParams(); // Récupère l'ID du questionnaire depuis l'URL
  const [questionnaire, setQuestionnaire] = useState<QuestionnaireData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentLanguage] = useState('fr'); // Langue par défaut, peut être dynamique si besoin

  useEffect(() => {
    const loadQuestionnaire = async () => {
      if (!id) return;
      setLoading(true);
      setError(null);
      try {
        const data = await fetchQuestionnaire(id as string);
        setQuestionnaire(data as QuestionnaireData);
      } catch (err) {
        setError('Impossible de charger le questionnaire.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    loadQuestionnaire();
  }, [id]);

  const handleBack = () => {
    router.back();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 p-4 md:p-8">
      <div className="max-w-4xl mx-auto bg-white rounded-2xl shadow-xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 bg-indigo-600 text-white">
          <h1 className="text-2xl font-bold">{questionnaire?.title || 'Questionnaire'}</h1>
          <button
            onClick={handleBack}
            className="flex items-center gap-2 px-4 py-2 bg-white text-indigo-600 rounded-lg hover:bg-gray-100 transition-colors shadow-md"
          >
            <ArrowLeft className="w-5 h-5" /> Retour
          </button>
        </div>

        {/* Contenu */}
        <div className="p-6">
          <AnimatePresence>
            {loading ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center justify-center py-16"
              >
                <Loader2 className="w-12 h-12 text-indigo-600 animate-spin" />
                <p className="mt-4 text-gray-600">Chargement du questionnaire...</p>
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
            ) : questionnaire ? (
              <RenderSummaryPreview
                sections={questionnaire.sections as any}
                currentLanguage={currentLanguage}
                onClose={handleBack} // Utilise onClose pour le bouton de fermeture si modal, sinon adapter
              />
            ) : (
              <p className="text-center text-gray-500 py-16">Aucun questionnaire trouvé.</p>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default QuestionnaireView;