'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import BuilderPanel from '@/presentation/components/FormBuilder/BuiderPanel'; // Assurez-vous du chemin correct vers BuilderPanel
import { fetchQuestionnaire, updateQuestionnaire } from '@/domain/utilities/questionnaireService';
import { Loader2, AlertCircle, ArrowLeft, Save } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Section, ReportConfig } from '@/presentation/components/FormBuilder/BuiderPanel'; // Assurez-vous d'importer les types nécessaires
import EditPanel from '@/presentation/components/FormBuilder/Editpanel';

interface QuestionnaireData {
  sections: Section[];
  reportConfig: ReportConfig;
  title: string;
  description?: string;
}

const QuestionnaireEdit: React.FC = () => {
  const router = useRouter();
  const { id } = useParams(); // Récupère l'ID du questionnaire depuis l'URL
  const [questionnaire, setQuestionnaire] = useState<QuestionnaireData | null>(null);
  const [formName, setFormName] = useState<string>('Questionnaire sans titre');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [currentLanguage] = useState('fr'); // Langue par défaut

  useEffect(() => {
    const loadQuestionnaire = async () => {
      if (!id) return;
      setLoading(true);
      setError(null);
      try {
        const data = await fetchQuestionnaire(id as string);
        setQuestionnaire(data);
        setFormName(data.title || 'Questionnaire sans titre');
      } catch (err) {
        setError('Impossible de charger le questionnaire.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    loadQuestionnaire();
  }, [id]);

  const handleSaveForm = async (name: string, sections: Section[], reportConfig: ReportConfig) => {
    if (!id) return;
    setSaving(true);
    try {
      await updateQuestionnaire(id as string, name, sections, reportConfig);
      alert('Questionnaire mis à jour avec succès !'); // Remplacer par un toast si disponible
    } catch (err) {
      setError('Erreur lors de la mise à jour.');
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handleBack = () => {
    router.back();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br  from-gray-50 to-indigo-50 p-4 md:p-8">
      <div className="max-w-6xl mx-auto bg-white rounded-2xl shadow-xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center mt-12 justify-between p-6 bg-indigo-600 text-white">
          <h1 className="text-2xl font-bold">Édition du Questionnaire</h1>
          <div className="flex items-center gap-4">
            <button
              onClick={handleBack}
              className="flex items-center gap-2 px-4 py-2 bg-white text-indigo-600 rounded-lg hover:bg-gray-100 transition-colors shadow-md"
            >
              <ArrowLeft className="w-5 h-5" /> Retour
            </button>
          </div>
        </div>

        {/* Contenu */}
        <div className="p-4 md:p-6">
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
              <EditPanel
                initialSections={questionnaire.sections as any}
                initialReportConfig={questionnaire.reportConfig}
                defaultLanguage={currentLanguage}
              />
            ) : (
              <p className="text-center text-gray-500 py-16">Aucun questionnaire trouvé.</p>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Loader pour la sauvegarde */}
      {saving && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg shadow-lg flex flex-col items-center">
            <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
            <p className="mt-2 text-sm text-gray-700">Sauvegarde en cours...</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default QuestionnaireEdit;