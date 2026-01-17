'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';

// Interface pour les données du formulaire
interface DiagnosticFormData {
  enterpriseName: string;
  enterpriseStatus: string[];
  countryCity: string;
  sector: string;
  creationDate: string;
  startDate: string;
  employeesNumber: string;
  evaluatorName: string;
  evaluatorRole: string;
}

// Définitions des options pour les statuts
const statusOptions = [
  'Groupe', 'Filiale', 'Ets', 'SARL', 'SA', 'ONG-Association', 'Entreprise publique',
  'Entreprise privée', 'Entreprise para-publique', 'Informelle', 'Locale', 'Multinationale', 'Autre'
];

// Données des pages
const pages = [
  {
    title: 'Identification de votre organisation/entreprise et de l’évaluateur',
    questions: [
      { id: 'enterpriseName', label: '1. Nom de l’entreprise *', type: 'text', help: 'Exemple : "Entreprise XYZ"' },
      { id: 'enterpriseStatus', label: '2. Statut de l’entreprise *', type: 'checkbox', help: 'Sélectionnez une ou plusieurs options (ex. : SARL, Multinationale)' },
      { id: 'countryCity', label: '3. Pays et ville siège de l’organisation *', type: 'text', help: 'Exemple : "France, Paris"' },
      { id: 'sector', label: '4. Secteurs d’activité *', type: 'text', help: 'Exemple : "Technologie, Services"' },
      { id: 'creationDate', label: '5. Date de création de l’organisation *', type: 'date', help: 'Exemple : 7 janvier 2019' },
      { id: 'startDate', label: '6. Date de démarrage des activités de l’organisation *', type: 'date', help: 'Exemple : 7 janvier 2019' },
      { id: 'employeesNumber', label: '7. Nombre d’employés *', type: 'text', help: 'Exemple : "50"' },
      { id: 'evaluatorName', label: '8. Nom et prénom de l’évaluateur (facultatif)', type: 'text', help: 'Exemple : "Jean Dupont"' },
      { id: 'evaluatorRole', label: '9. Fonction de l’évaluateur (facultatif)', type: 'text', help: 'Exemple : "Responsable Qualité"' },
    ],
  },
  // Ajouter d'autres pages ici si nécessaire (ex. Art. 4, etc.)
];

export default function DiagnosticISO9001Page() {
  const router = useRouter();
  const [formData, setFormData] = useState<DiagnosticFormData>({
    enterpriseName: '',
    enterpriseStatus: [],
    countryCity: '',
    sector: '',
    creationDate: '',
    startDate: '',
    employeesNumber: '',
    evaluatorName: '',
    evaluatorRole: '',
  });
  const [showHelp, setShowHelp] = useState<{ [key: string]: boolean }>({});
  const [showInitialGuide, setShowInitialGuide] = useState(true);
  const [currentPage, setCurrentPage] = useState(0);
  const [showSummary, setShowSummary] = useState(false);
  const [showRHDialog, setShowRHDialog] = useState(false);

  useEffect(() => {
    setShowHelp(Object.fromEntries(pages[currentPage].questions.map(q => [q.id, false])));
  }, [currentPage]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleStatusChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { value, checked } = e.target;
    setFormData((prev) => {
      const newStatus = checked
        ? [...prev.enterpriseStatus, value]
        : prev.enterpriseStatus.filter((status) => status !== value);
      return { ...prev, enterpriseStatus: newStatus };
    });
  };

  const handleHelpToggle = (field: string) => {
    setShowHelp((prev) => ({ ...prev, [field]: !prev[field] }));
  };

  const handleNext = () => {
    if (currentPage < pages.length - 1) {
      setCurrentPage((prev) => prev + 1);
    } else {
      setShowSummary(true);
    }
  };

  const handleBack = () => {
    if (currentPage > 0) setCurrentPage((prev) => prev - 1);
  };

  const handleRHDecision = (accept: boolean) => {
    if (accept) {
      // Logique pour envoyer les données aux professionnels RH (à implémenter avec Firebase)
      console.log('Données envoyées aux RH', formData);
    }
    setShowRHDialog(false);
    router.push('/recruteur/outils');
  };

  return (
    <div className="min-h-screen bg-gray-100 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center mb-10"
        >
          <h1 className="text-4xl font-bold text-gray-900 sm:text-5xl tracking-tight">
            DIAGNOSTIC SELON LA NORME ISO 9001:2015
          </h1>
          <p className="mt-4 text-lg text-gray-600 max-w-2xl mx-auto">
            Cet outil permet d’évaluer la progression et la mise en place de votre système de management de la qualité.
          </p>
        </motion.div>

        {/* Guide initial */}
        <AnimatePresence>
          {showInitialGuide && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-blue-500 bg-opacity-90 flex items-center justify-center z-50"
              onClick={() => setShowInitialGuide(false)}
            >
              <div className="bg-white p-6 rounded-lg max-w-md text-center">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">
                  Bienvenue dans le diagnostic ISO 9001:2015 !
                </h2>
                <p className="text-gray-600">
                  Cliquez sur les boutons (?) à côté de chaque question pour obtenir une explication ou un exemple de réponse.
                </p>
                <button
                  className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                  onClick={() => setShowInitialGuide(false)}
                >
                  Commencer
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Formulaire */}
        <AnimatePresence mode="wait">
          {!showSummary && (
            <motion.div
              key={currentPage}
              initial={{ opacity: 0, x: 300 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -300 }}
              transition={{ duration: 0.3 }}
              className="bg-white shadow-lg rounded-xl p-6"
            >
              <h2 className="text-2xl font-semibold text-gray-900 mb-6 border-b pb-2">
                {pages[currentPage].title}
              </h2>
              {pages[currentPage].questions.map((question) => (
                <div key={question.id} className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {question.label}
                    <button
                      onClick={() => handleHelpToggle(question.id)}
                      className="ml-2 text-blue-600 hover:text-blue-800 rounded-full w-6 h-6 flex items-center justify-center bg-gray-200 hover:bg-gray-300"
                    >
                      ?
                    </button>
                  </label>
                  {question.type === 'text' && (
                    <input
                      type="text"
                      name={question.id}
                      value={formData[question.id as keyof DiagnosticFormData] as string}
                      onChange={handleChange}
                      className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      required={question.label.includes('*')}
                    />
                  )}
                  {question.type === 'checkbox' && (
                    <div className="space-y-2">
                      {statusOptions.map((option) => (
                        <div key={option} className="flex items-center">
                          <input
                            type="checkbox"
                            name={question.id}
                            value={option}
                            checked={formData.enterpriseStatus.includes(option)}
                            onChange={handleStatusChange}
                            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                          />
                          <label className="ml-2 text-sm text-gray-600">{option}</label>
                        </div>
                      ))}
                    </div>
                  )}
                  {question.type === 'date' && (
                    <input
                      type="date"
                      name={question.id}
                      value={formData[question.id as keyof DiagnosticFormData] as string}
                      onChange={handleChange}
                      className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      required={question.label.includes('*')}
                    />
                  )}
                  <AnimatePresence>
                    {showHelp[question.id] && (
                      <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="mt-2 p-3 bg-blue-50 text-gray-700 rounded-md"
                      >
                        {question.help}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ))}
              <div className="flex justify-between mt-6">
                {currentPage > 0 && (
                  <button
                    onClick={handleBack}
                    className="px-4 py-2 bg-gray-300 text-gray-800 rounded-md hover:bg-gray-400"
                  >
                    Précédent
                  </button>
                )}
                <button
                  onClick={handleNext}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                >
                  {currentPage < pages.length - 1 ? 'Suivant' : 'Terminer'}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Récapitulatif */}
        <AnimatePresence>
          {showSummary && (
            <motion.div
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 50 }}
              className="bg-white shadow-lg rounded-xl p-6 mt-6"
            >
              <h2 className="text-2xl font-semibold text-gray-900 mb-6">Récapitulatif du diagnostic</h2>
              <ul className="list-disc pl-5 space-y-2">
                <li><strong>Nom de l’entreprise :</strong> {formData.enterpriseName}</li>
                <li><strong>Statut de l’entreprise :</strong> {formData.enterpriseStatus.join(', ')}</li>
                <li><strong>Pays et ville :</strong> {formData.countryCity}</li>
                <li><strong>Secteur :</strong> {formData.sector}</li>
                <li><strong>Date de création :</strong> {formData.creationDate}</li>
                <li><strong>Date de démarrage :</strong> {formData.startDate}</li>
                <li><strong>Nombre d’employés :</strong> {formData.employeesNumber}</li>
                <li><strong>Évaluateur :</strong> {formData.evaluatorName} ({formData.evaluatorRole})</li>
              </ul>
              <button
                onClick={() => setShowRHDialog(true)}
                className="mt-6 w-full py-2.5 px-4 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                Voir les options
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Dialogue RH */}
        <AnimatePresence>
          {showRHDialog && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
            >
              <motion.div
                initial={{ scale: 0.7 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0.7 }}
                className="bg-white p-6 rounded-lg max-w-md text-center"
              >
                <h2 className="text-xl font-semibold text-gray-900 mb-4">
                  Souhaitez-vous une évaluation par des professionnels RH ?
                </h2>
                <p className="text-gray-600 mb-6">
                  Nos experts peuvent analyser vos données pour un diagnostic approfondi.
                </p>
                <div className="flex justify-around">
                  <button
                    onClick={() => handleRHDecision(true)}
                    className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
                  >
                    Oui
                  </button>
                  <button
                    onClick={() => handleRHDecision(false)}
                    className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700"
                  >
                    Non
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}