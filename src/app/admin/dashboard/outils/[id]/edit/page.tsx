'use client';

import { useEffect, useState, ChangeEvent } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { fetchOutil, updateOutil } from '@/domain/utilities/outilsServices';
import { fetchQuestionnaires } from '@/domain/utilities/questionnaireService';
import { motion, AnimatePresence } from 'framer-motion';
import { Loader2, CheckCircle, AlertCircle, Save, ArrowLeft } from 'lucide-react';

// Types pour Outil et Questionnaire
interface Questionnaire {
  _id: string;
  title: string;
}

interface OutilConfig {
  visibility: string[]; // e.g., ['candidats', 'recruteurs', 'public']
  isPaid: boolean;
  allowPublicLink: boolean;
  allowPrivateLink: boolean;
}

const OutilEdit: React.FC = () => {
  const router = useRouter();
  const { id } = useParams();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedQuestionnaires, setSelectedQuestionnaires] = useState<string[]>([]);
  const [config, setConfig] = useState<OutilConfig>({
    visibility: [],
    isPaid: false,
    allowPublicLink: false,
    allowPrivateLink: false,
  });
  const [questionnaires, setQuestionnaires] = useState<Questionnaire[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'general' | 'questionnaires' | 'config'>('general');

  useEffect(() => {
    const loadData = async () => {
      if (!id) return;
      setLoading(true);
      try {
        const outilData = await fetchOutil(id as string);
        setTitle(outilData.title || '');
        setDescription(outilData.description || '');
        setSelectedQuestionnaires(outilData.configurations?.questionnaires || []);
        setConfig(outilData.configurations || {
          visibility: [],
          isPaid: false,
          allowPublicLink: false,
          allowPrivateLink: false,
        });

        const qData = await fetchQuestionnaires();
        setQuestionnaires(qData as any);
      } catch (err) {
        setError('Impossible de charger les données.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [id]);

  const handleVisibilityChange = (value: string) => {
    setConfig(prev => ({
      ...prev,
      visibility: prev.visibility.includes(value)
        ? prev.visibility.filter(v => v !== value)
        : [...prev.visibility, value]
    }));
  };

  const handleSave = async () => {
    if (!title.trim()) {
      setError('Le titre est requis.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await updateOutil(id as string, title, description, { ...config, questionnaires: selectedQuestionnaires });
      setSuccess('Outil mis à jour avec succès !');
      setTimeout(() => router.push('/admin/dashboard/outils'), 2000);
    } catch (err) {
      setError('Erreur lors de la mise à jour.');
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const filteredQuestionnaires = questionnaires.filter(q =>
    q.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-indigo-50 p-4 md:p-8">
      <div className="max-w-4xl mx-auto bg-white rounded-2xl shadow-xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 bg-indigo-600 text-white">
          <h1 className="text-2xl font-bold">Édition d'un Outil</h1>
          <button
            onClick={() => router.back()}
            className="flex items-center gap-2 px-4 py-2 bg-white text-indigo-600 rounded-lg hover:bg-gray-100 transition-colors shadow-md"
          >
            <ArrowLeft className="w-5 h-5" /> Retour
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b bg-gray-50">
          <button
            onClick={() => setActiveTab('general')}
            className={`px-6 py-3 text-sm font-medium ${activeTab === 'general' ? 'border-b-2 border-indigo-600 text-indigo-600' : 'text-gray-600 hover:text-gray-900'}`}
          >
            Général
          </button>
          <button
            onClick={() => setActiveTab('questionnaires')}
            className={`px-6 py-3 text-sm font-medium ${activeTab === 'questionnaires' ? 'border-b-2 border-indigo-600 text-indigo-600' : 'text-gray-600 hover:text-gray-900'}`}
          >
            Questionnaires
          </button>
          <button
            onClick={() => setActiveTab('config')}
            className={`px-6 py-3 text-sm font-medium ${activeTab === 'config' ? 'border-b-2 border-indigo-600 text-indigo-600' : 'text-gray-600 hover:text-gray-900'}`}
          >
            Configuration
          </button>
        </div>

        {/* Contenu des tabs */}
        <div className="p-6 space-y-6">
          <AnimatePresence mode="wait">
            {activeTab === 'general' && (
              <motion.div
                key="general"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-6"
              >
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Titre</label>
                  <input
                    type="text"
                    value={title}
                    onChange={e => setTitle(e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                    placeholder="Titre de l'outil"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                  <textarea
                    value={description}
                    onChange={e => setDescription(e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                    rows={4}
                    placeholder="Description détaillée de l'outil"
                  />
                </div>
              </motion.div>
            )}

            {activeTab === 'questionnaires' && (
              <motion.div
                key="questionnaires"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-4"
              >
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Rechercher un questionnaire..."
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 mb-4"
                />
                {loading ? (
                  <div className="flex justify-center py-4">
                    <Loader2 className="w-6 h-6 text-indigo-600 animate-spin" />
                  </div>
                ) : (
                  <div className="space-y-2 max-h-64 overflow-y-auto border border-gray-300 rounded-lg p-3 bg-gray-50">
                    {filteredQuestionnaires.length === 0 ? (
                      <p className="text-center text-gray-500">Aucun questionnaire trouvé</p>
                    ) : (
                      filteredQuestionnaires.map(q => (
                        <label key={q._id} className="flex items-center gap-3 text-sm cursor-pointer p-2 hover:bg-indigo-50 rounded-md transition-colors">
                          <input
                            type="checkbox"
                            checked={selectedQuestionnaires.includes(q._id)}
                            onChange={() => {
                              setSelectedQuestionnaires(prev =>
                                prev.includes(q._id) ? prev.filter(id => id !== q._id) : [...prev, q._id]
                              );
                            }}
                            className="h-5 w-5 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500"
                          />
                          {q.title}
                        </label>
                      ))
                    )}
                  </div>
                )}
              </motion.div>
            )}

            {activeTab === 'config' && (
              <motion.div
                key="config"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-6"
              >
                {/* Visibilité */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Visibilité</label>
                  <div className="space-y-3">
                    {['candidats', 'recruteurs', 'public'].map(option => (
                      <label key={option} className="flex items-center gap-3 text-sm cursor-pointer p-2 hover:bg-indigo-50 rounded-md transition-colors">
                        <input
                          type="checkbox"
                          checked={config.visibility.includes(option)}
                          onChange={() => handleVisibilityChange(option)}
                          className="h-5 w-5 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500"
                        />
                        {option.charAt(0).toUpperCase() + option.slice(1)}
                      </label>
                    ))}
                  </div>
                </div>

                {/* Payant */}
                <label className="flex items-center gap-3 text-sm font-medium text-gray-700 cursor-pointer p-2 hover:bg-indigo-50 rounded-md transition-colors">
                  <input
                    type="checkbox"
                    checked={config.isPaid}
                    onChange={e => setConfig(prev => ({ ...prev, isPaid: e.target.checked }))}
                    className="h-5 w-5 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500"
                  />
                  Outil payant
                </label>

                {/* Lien Public */}
                <label className="flex items-center gap-3 text-sm font-medium text-gray-700 cursor-pointer p-2 hover:bg-indigo-50 rounded-md transition-colors">
                  <input
                    type="checkbox"
                    checked={config.allowPublicLink}
                    onChange={e => setConfig(prev => ({ ...prev, allowPublicLink: e.target.checked }))}
                    className="h-5 w-5 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500"
                  />
                  Autoriser lien public
                </label>

                {/* Lien Privé */}
                <label className="flex items-center gap-3 text-sm font-medium text-gray-700 cursor-pointer p-2 hover:bg-indigo-50 rounded-md transition-colors">
                  <input
                    type="checkbox"
                    checked={config.allowPrivateLink}
                    onChange={e => setConfig(prev => ({ ...prev, allowPrivateLink: e.target.checked }))}
                    className="h-5 w-5 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500"
                  />
                  Autoriser lien privé (partage pour réponses)
                </label>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Boutons */}
          <div className="flex justify-end gap-4 pt-6 border-t">
            <button
              onClick={() => router.back()}
              className="px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 transition-colors"
            >
              Annuler
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
            >
              {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
              {saving ? 'Enregistrement...' : 'Enregistrer'}
            </button>
          </div>
        </div>

        {/* Messages */}
        {error && <p className="text-red-600 mt-4 p-4 bg-red-50 rounded-lg">{error}</p>}
        {success && <p className="text-green-600 mt-4 p-4 bg-green-50 rounded-lg">{success}</p>}
      </div>
    </div>
  );
};

export default OutilEdit;