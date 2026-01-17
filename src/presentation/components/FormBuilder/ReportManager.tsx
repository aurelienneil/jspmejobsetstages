// @ts-nocheck
'use client';

import { useState, useRef } from 'react';
import { motion, AnimatePresence, Variants, Easing } from 'framer-motion';
import { Save, X, PlusCircle, Trash2, FileText, UserCheck, Mail, Archive, BarChart2, PieChart, LineChart, Edit2, Eye, EyeOff } from 'lucide-react';
import CodeMirror from '@uiw/react-codemirror';
import { javascript } from '@codemirror/lang-javascript';
import { autocompletion, Completion, CompletionContext, CompletionResult } from '@codemirror/autocomplete';
import { dracula } from '@uiw/codemirror-theme-dracula';

// Types étendus pour inclure les nouveaux aspects
interface TranslationMap {
  label?: string;
  title?: string;
  subtitle?: string; // Ajout pour sous-titres
}

interface ExtendedQuestion {
  id: string;
  questionNumber: number;
  label: string;
  translations?: { [lang: string]: TranslationMap };
}

interface Section {
  id: string;
  title: string;
  description?: string;
  questions: ExtendedQuestion[];
  translations: { [lang: string]: TranslationMap };
}

interface DataDisplayConfig {
  format: 'table' | 'shortText' | 'longText' | 'graph';
  color?: string;
  fontSize?: number;
  textAlign?: 'left' | 'center' | 'right';
  borderRadius?: number;
  graphType?: 'bar' | 'line' | 'pie' | 'scatter'; // Pour graphes, comme Excel
  graphDataSources?: string[]; // Sources de données (variables comme ${Q1}, ${section1})
  graphLabels?: string[]; // Labels pour axes ou légendes
  graphOptions?: { // Options avancées pour personnalisation
    showLegend?: boolean;
    axisXLabel?: string;
    axisYLabel?: string;
    gridLines?: boolean;
  };
}

interface Variable { // Nouveau: Variables calculées, non affichées par défaut, sans style
  id: string;
  type: 'standard' | 'calculated' | 'function';
  name: string;
  value: string; // Expression JS
}

interface DisplayedData { // Nouveau: Données affichées, avec référence à variable ou expression directe, et config de style
  id: string;
  name: string;
  reference: string; // Nom de variable ou expression directe
  displayConfig: DataDisplayConfig;
}

interface PostReportAction {
  id: string;
  type: 'download_pdf' | 'request_expertise' | 'email_report' | 'archive';
  enabled: boolean;
  config?: {
    pdfTemplate?: 'standard' | 'detailed' | 'custom';
    expertiseType?: 'basic' | 'advanced';
    emailRecipients?: string[];
  };
}

export interface ReportConfig {
  id: string;
  title: string;
  subtitle?: string; // Ajout pour sous-titre global du rapport
  sectionsToInclude: string[]; // IDs de sections
  questionsToInclude: string[]; // IDs de questions spécifiques (indépendantes des sections)
  variables: Variable[]; // Nouveau: Variables calculées
  displayedData: DisplayedData[]; // Nouveau: Données affichées avec style
  postActions: PostReportAction[];
  displayOptions: {
    showSummary: boolean;
    showDetails: boolean;
    sendResponses: boolean; // Décider si les réponses sont envoyées à la fin
    textFormat?: 'table' | 'shortText' | 'longText';
    defaultColor?: string;
    defaultFontSize?: number;
    defaultTextAlign?: 'left' | 'center' | 'right';
  };
  translations?: { [key: string]: { title: string; subtitle?: string } };
}

interface ReportManagerProps {
  sections: Section[];
  reportConfig: ReportConfig;
  onSave: (config: ReportConfig) => void;
  onCancel: () => void;
  currentLanguage: string;
}

export default function ReportManager({
  sections,
  reportConfig,
  onSave,
  onCancel,
  currentLanguage,
}: ReportManagerProps) {
  const [config, setConfig] = useState<ReportConfig>({
    ...reportConfig,
    subtitle: reportConfig.subtitle || '',
    questionsToInclude: reportConfig.questionsToInclude || [],
    variables: reportConfig.variables || [],
    displayedData: reportConfig.displayedData || [],
    postActions: reportConfig.postActions || [],
    displayOptions: {
      showSummary: reportConfig.displayOptions?.showSummary ?? true,
      showDetails: reportConfig.displayOptions?.showDetails ?? true,
      sendResponses: reportConfig.displayOptions?.sendResponses ?? false, // Par défaut: non envoyé
      textFormat: reportConfig.displayOptions?.textFormat ?? 'table',
      defaultColor: reportConfig.displayOptions?.defaultColor ?? '#000000',
      defaultFontSize: reportConfig.displayOptions?.defaultFontSize ?? 16,
      defaultTextAlign: reportConfig.displayOptions?.defaultTextAlign ?? 'left',
    },
  });
  const [activeTab, setActiveTab] = useState<'display' | 'postActions'>('display');
  const [showAddVariableModal, setShowAddVariableModal] = useState(false); // Nouveau modal pour variables
  const [showAddDisplayedDataModal, setShowAddDisplayedDataModal] = useState(false); // Nouveau modal pour données affichées
  const [newVariable, setNewVariable] = useState<Partial<Variable>>({
    type: 'standard',
    name: '',
    value: '',
  });
  const [newDisplayedData, setNewDisplayedData] = useState<Partial<DisplayedData>>({
    name: '',
    reference: '',
    displayConfig: { format: 'table', textAlign: 'left', fontSize: 16 },
  });
  const [selectedQuestionId, setSelectedQuestionId] = useState<string>('');

  // Autocomplétion pour sections (${section1}), questions (${Q1}), variables définies, et fonctions Excel-like détaillées
  const completions = (context: CompletionContext): CompletionResult | null => {
    const wordMatch = context.matchBefore(/\$\{[\w]*/) || context.matchBefore(/\w+/);
    if (!wordMatch || wordMatch.from == wordMatch.to && !context.explicit) return null;

    const word = wordMatch.text.toLowerCase();
    const from = wordMatch.from;

    const sectionCompletions = sections.map((s, index) => ({
      label: `\${section${index + 1}}`,
      type: 'variable',
      info: `(Section) ${s.translations?.[currentLanguage]?.title || s.title} - Utilisez pour sommer, moyenner, etc. les réponses de cette section.`,
    })).filter((item) => item.label.toLowerCase().startsWith(word));

    const questionCompletions = sections.flatMap((s) => s.questions).map((q) => ({
      label: `\${Q${q.questionNumber}}`,
      type: 'variable',
      info: `(Question) ${q.translations?.[currentLanguage]?.label || q.label} - Valeur de réponse pour cette question spécifique.`,
    })).filter((item) => item.label.toLowerCase().startsWith(word));

    const functionCompletions = [
      { label: 'sum', type: 'function', info: 'Calcule la somme des valeurs dans une plage (ex: sum(${section1}), sum([${Q1}, ${Q2}])) - Similaire à SOMME dans Excel.' },
      { label: 'average', type: 'function', info: 'Calcule la moyenne arithmétique d’une plage (ex: average(${section1}), average([${Q1}, ${Q2}])) - Similaire à MOYENNE dans Excel.' },
      { label: 'max', type: 'function', info: 'Retourne la valeur maximale dans une plage (ex: max(${section1}), max(${Q1}, ${Q2})) - Similaire à MAX dans Excel.' },
      { label: 'min', type: 'function', info: 'Retourne la valeur minimale dans une plage (ex: min(${section1}), min(${Q1}, ${Q2})) - Similaire à MIN dans Excel.' },
      { label: 'count', type: 'function', info: 'Compte le nombre d’éléments non vides dans une plage (ex: count(${section1})) - Similaire à NB dans Excel.' },
      { label: 'if', type: 'function', info: 'Évalue une condition et retourne une valeur si vrai, une autre si faux (ex: if(${Q1} > 10, "Haut", "Bas")) - Similaire à SI dans Excel.' },
      { label: 'concat', type: 'function', info: 'Concatène plusieurs chaînes ou valeurs (ex: concat("Score: ", ${Q1})) - Similaire à CONCAT dans Excel.' },
      { label: 'round', type: 'function', info: 'Arrondit une valeur à un nombre spécifié de décimales (ex: round(${Q1}, 2)) - Similaire à ARRONDI dans Excel.' },
      { label: 'stdev', type: 'function', info: 'Calcule l’écart-type d’une plage (ex: stdev(${section1})) - Similaire à ECARTYPE.STANDARD dans Excel.' },
      { label: 'variance', type: 'function', info: 'Calcule la variance d’une plage (ex: variance(${section1})) - Similaire à VAR dans Excel.' },
      { label: 'median', type: 'function', info: 'Retourne la médiane d’une plage (ex: median(${section1})) - Similaire à MEDIANE dans Excel.' },
      { label: 'countif', type: 'function', info: 'Compte les éléments répondant à une condition (ex: countif(${section1}, ">10")) - Similaire à NB.SI dans Excel.' },
      { label: 'sumif', type: 'function', info: 'Somme les éléments répondant à une condition (ex: sumif(${section1}, ">10")) - Similaire à SOMME.SI dans Excel.' },
      // Ajouter d'autres fonctions Excel si nécessaire
    ].filter((item) => item.label.toLowerCase().startsWith(word));

    const variableCompletions = (config.variables || []).map((varItem) => ({
      label: varItem.name,
      type: 'variable',
      info: `(Variable définie) ${varItem.name} (${varItem.type}) - Utilisez comme ${varItem.name} dans les expressions.`,
    })).filter((item) => item.label.toLowerCase().startsWith(word));

    const options = [...sectionCompletions, ...questionCompletions, ...functionCompletions, ...variableCompletions];

    if (options.length === 0) return null;

    return { from, options };
  };

  // Ajouter une variable
  const handleAddVariable = () => {
    if (!newVariable.name || !newVariable.value) {
      alert('Le nom et la valeur sont requis.');
      return;
    }
    if (config.variables?.some((varItem) => varItem.name === newVariable.name)) {
      alert('Le nom de la variable doit être unique.');
      return;
    }
    const newVar: Variable = {
      id: `var-${Date.now()}`,
      type: newVariable.type as Variable['type'],
      name: newVariable.name,
      value: newVariable.value,
    };
    setConfig({
      ...config,
      variables: [...(config.variables || []), newVar],
    });
    setNewVariable({
      type: 'standard',
      name: '',
      value: '',
    });
    setShowAddVariableModal(false);
  };

  // Supprimer une variable
  const handleDeleteVariable = (id: string) => {
    setConfig({
      ...config,
      variables: (config.variables || []).filter((varItem) => varItem.id !== id),
    });
  };

  // Ajouter une donnée affichée
  const handleAddDisplayedData = () => {
    if (!newDisplayedData.name || !newDisplayedData.reference) {
      alert('Le nom et la référence sont requis.');
      return;
    }
    if (config.displayedData?.some((data) => data.name === newDisplayedData.name)) {
      alert('Le nom de la donnée doit être unique.');
      return;
    }
    const newDataItem: DisplayedData = {
      id: `data-${Date.now()}`,
      name: newDisplayedData.name,
      reference: newDisplayedData.reference,
      displayConfig: newDisplayedData.displayConfig as DataDisplayConfig,
    };
    setConfig({
      ...config,
      displayedData: [...(config.displayedData || []), newDataItem],
    });
    setNewDisplayedData({
      name: '',
      reference: '',
      displayConfig: { format: 'table', textAlign: 'left', fontSize: 16 },
    });
    setShowAddDisplayedDataModal(false);
  };

  // Supprimer une donnée affichée
  const handleDeleteDisplayedData = (id: string) => {
    setConfig({
      ...config,
      displayedData: (config.displayedData || []).filter((data) => data.id !== id),
    });
  };

  // Ajouter une action post-rapport
  const handleAddPostAction = () => {
    const newAction = {
      id: `action-${Date.now()}`,
      type: 'download_pdf' as const,
      enabled: true,
      config: { pdfTemplate: 'standard' },
    };
    setConfig({
      ...config,
      postActions: [...(config.postActions || []), newAction],
    });
  };

  // Supprimer une action post-rapport
  const handleDeletePostAction = (id: string) => {
    setConfig({
      ...config,
      postActions: (config.postActions || []).filter((action) => action.id !== id),
    });
  };

  // Mettre à jour une action post-rapport
  const handleUpdatePostAction = (id: string, field: keyof PostReportAction['config'], value: any) => {
    setConfig({
      ...config,
      postActions: (config.postActions || []).map((action) =>
        action.id === id ? { ...action, config: { ...action.config, [field]: value } } : action
      ),
    });
  };

  // Sauvegarder la configuration (inclut enregistrement pour réponses futures)
  const handleSave = () => {
    if (!config.title.trim()) {
      alert('Le titre du rapport est requis.');
      return;
    }
    onSave({
      ...config,
      translations: {
        ...config.translations,
        [currentLanguage]: { title: config.title, subtitle: config.subtitle },
      },
    });
  };

  const variants: Variants = {
    hidden: { opacity: 0, scale: 0.95 },
    visible: { opacity: 1, scale: 1, transition: { duration: 0.4, ease: 'easeOut' as Easing } },
    exit: { opacity: 0, scale: 0.95, transition: { duration: 0.3 } },
  };

  const availableQuestions = sections.flatMap((s) => s.questions).filter((q) => !config.questionsToInclude.includes(q.id));

  const addSelectedQuestion = () => {
    if (selectedQuestionId) {
      setConfig({
        ...config,
        questionsToInclude: [...config.questionsToInclude, selectedQuestionId],
      });
      setSelectedQuestionId('');
    }
  };

  const removeQuestion = (id: string) => {
    setConfig({
      ...config,
      questionsToInclude: config.questionsToInclude.filter((qid) => qid !== id),
    });
  };

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-start justify-center pt-12 px-4 sm:px-6 lg:px-8 bg-gray-900 bg-opacity-50 overflow-auto"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <div className="absolute inset-0" onClick={onCancel} />
      <motion.div
        className="relative bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-auto p-4 sm:p-6 lg:p-8"
        variants={variants}
        initial="hidden"
        animate="visible"
        exit="exit"
      >
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl sm:text-2xl font-bold text-gray-800">Gestionnaire de rapport et affichage</h2>
          <motion.button
            onClick={onCancel}
            className="p-2 text-gray-600 hover:text-gray-800 rounded-full bg-gray-100 hover:bg-gray-200 transition-colors shadow-sm"
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
          >
            <X className="w-6 h-6" />
          </motion.button>
        </div>

        {/* Onglets */}
        <div className="flex flex-wrap space-x-1 bg-gray-100 rounded-lg p-1 mb-6">
          {['display', 'postActions'].map((tab) => (
            <motion.button
              key={tab}
              className={`px-4 py-2 font-medium rounded-lg text-sm ${
                activeTab === tab ? 'bg-blue-600 text-white shadow-sm' : 'text-gray-600 hover:bg-gray-200'
              }`}
              onClick={() => setActiveTab(tab as any)}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              {tab === 'display' ? 'Affichage et Calculs' : 'Actions Post-Rapport'}
            </motion.button>
          ))}
        </div>

        {/* Contenu des onglets */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            variants={variants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="space-y-6"
          >
            {activeTab === 'display' && (
              <section>
                <h3 className="text-lg font-semibold text-gray-800 mb-4">Configuration de l’affichage et des calculs</h3>
                <div className="mb-6">
                  <label className="text-sm font-medium text-gray-600">Titre du rapport</label>
                  <input
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    value={config.title}
                    onChange={(e) => setConfig({ ...config, title: e.target.value })}
                    placeholder="Titre du rapport"
                  />
                </div>
                <div className="mb-6">
                  <label className="text-sm font-medium text-gray-600">Sous-titre du rapport</label>
                  <input
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    value={config.subtitle || ''}
                    onChange={(e) => setConfig({ ...config, subtitle: e.target.value })}
                    placeholder="Sous-titre optionnel"
                  />
                </div>
                <div className="mb-6">
                  <label className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                      checked={config.displayOptions.sendResponses}
                      onChange={(e) => setConfig({
                        ...config,
                        displayOptions: { ...config.displayOptions, sendResponses: e.target.checked },
                      })}
                    />
                    <span className="text-sm font-medium text-gray-600">Envoyer les réponses à la fin du questionnaire</span>
                  </label>
                </div>
                <div className="mb-6">
                  <h4 className="text-md font-semibold text-gray-700 mb-2">Sections à afficher</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {sections.map((section, index) => (
                      <div key={section.id} className="flex flex-col space-y-2">
                        <label className="flex items-center space-x-2">
                          <input
                            type="checkbox"
                            className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                            checked={config.sectionsToInclude.includes(section.id)}
                            onChange={() => {
                              setConfig({
                                ...config,
                                sectionsToInclude: config.sectionsToInclude.includes(section.id)
                                  ? config.sectionsToInclude.filter((id) => id !== section.id)
                                  : [...config.sectionsToInclude, section.id],
                              });
                            }}
                          />
                          <span>{section.translations?.[currentLanguage]?.title || section.title}</span>
                        </label>
                        {config.sectionsToInclude.includes(section.id) && (
                          <input
                            className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
                            placeholder="Sous-titre pour cette section"
                            value={section.translations?.[currentLanguage]?.subtitle || ''}
                            onChange={(e) => {
                              // Mise à jour locale pour l'affichage (pas persisté dans sections, car c'est pour le rapport)
                              const updatedSections = sections.map((s) =>
                                s.id === section.id
                                  ? {
                                      ...s,
                                      translations: {
                                        ...s.translations,
                                        [currentLanguage]: { ...s.translations?.[currentLanguage], subtitle: e.target.value },
                                      },
                                    }
                                  : s
                              );
                              // Note: Ceci est une mise à jour locale ; persister si nécessaire via props
                            }}
                          />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
                <div className="mb-6">
                  <h4 className="text-md font-semibold text-gray-700 mb-2">Questions spécifiques à afficher</h4>
                  <div className="space-y-4">
                    {availableQuestions.length > 0 ? (
                      <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-2">
                        <select
                          className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                          value={selectedQuestionId}
                          onChange={(e) => setSelectedQuestionId(e.target.value)}
                        >
                          <option value="">Sélectionnez une question à ajouter</option>
                          {availableQuestions.map((q) => (
                            <option key={q.id} value={q.id}>
                              Q{q.questionNumber}: {q.translations?.[currentLanguage]?.label || q.label}
                            </option>
                          ))}
                        </select>
                        <motion.button
                          onClick={addSelectedQuestion}
                          disabled={!selectedQuestionId}
                          className={`px-4 py-2 rounded-lg flex items-center transition-colors shadow-md ${
                            selectedQuestionId ? 'bg-green-600 text-white hover:bg-green-700' : 'bg-gray-300 text-gray-600 cursor-not-allowed'
                          }`}
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                        >
                          <PlusCircle className="w-5 h-5 mr-2" /> Ajouter
                        </motion.button>
                      </div>
                    ) : (
                      <p className="text-sm text-gray-500">Aucune question supplémentaire disponible.</p>
                    )}
                    <div className="space-y-2">
                      {config.questionsToInclude.map((id) => {
                        const q = sections.flatMap((s) => s.questions).find((question) => question.id === id);
                        if (!q) return null;
                        return (
                          <motion.div
                            key={id}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            className="flex items-center justify-between bg-gray-50 p-3 rounded-lg shadow-sm border border-gray-200"
                          >
                            <span className="text-sm text-gray-700">
                              Q{q.questionNumber}: {q.translations?.[currentLanguage]?.label || q.label}
                            </span>
                            <motion.button
                              onClick={() => removeQuestion(id)}
                              className="p-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 hover:text-red-800 transition-colors shadow-sm"
                              whileHover={{ scale: 1.1 }}
                              whileTap={{ scale: 0.9 }}
                            >
                              <Trash2 className="w-5 h-5" />
                            </motion.button>
                          </motion.div>
                        );
                      })}
                    </div>
                  </div>
                </div>
                <div className="mb-6">
                  <h4 className="text-md font-semibold text-gray-700 mb-2">Variables (calculées, utilisables dans expressions)</h4>
                  <motion.button
                    onClick={() => setShowAddVariableModal(true)}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg flex items-center hover:bg-green-700 transition-colors shadow-md"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <PlusCircle className="w-5 h-5 mr-2" /> Ajouter une variable
                  </motion.button>
                  <div className="mt-4 space-y-4">
                    {config.variables?.map((varItem) => (
                      <motion.div
                        key={varItem.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="flex flex-col sm:flex-row items-start sm:items-center space-y-2 sm:space-y-0 sm:space-x-4 bg-gray-50 p-4 rounded-lg shadow-sm border border-gray-200"
                      >
                        <span className="font-medium">{varItem.name}</span>
                        <span className="text-sm text-gray-600">
                          ({varItem.type}: {varItem.value})
                        </span>
                        <motion.button
                          onClick={() => handleDeleteVariable(varItem.id)}
                          className="p-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 hover:text-red-800 transition-colors shadow-sm"
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.9 }}
                        >
                          <Trash2 className="w-5 h-5" />
                        </motion.button>
                      </motion.div>
                    ))}
                  </div>
                </div>
                <div className="mb-6">
                  <h4 className="text-md font-semibold text-gray-700 mb-2">Données à afficher (avec style)</h4>
                  <p className="text-sm text-gray-500 mb-2">La gestion des graphiques n'est pas encore disponible.</p>
                  <motion.button
                    onClick={() => setShowAddDisplayedDataModal(true)}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg flex items-center hover:bg-green-700 transition-colors shadow-md"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <PlusCircle className="w-5 h-5 mr-2" /> Ajouter une donnée affichée
                  </motion.button>
                  <div className="mt-4 space-y-4">
                    {config.displayedData?.map((data) => (
                      <motion.div
                        key={data.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="flex flex-col sm:flex-row items-start sm:items-center space-y-2 sm:space-y-0 sm:space-x-4 bg-gray-50 p-4 rounded-lg shadow-sm border border-gray-200"
                      >
                        <span className="font-medium">{data.name}</span>
                        <span className="text-sm text-gray-600">
                          (Référence: {data.reference})
                        </span>
                        <span className="text-sm text-gray-600">Affichage: {data.displayConfig.format}{data.displayConfig.format === 'graph' ? ` (${data.displayConfig.graphType})` : ''}</span>
                        <motion.button
                          onClick={() => handleDeleteDisplayedData(data.id)}
                          className="p-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 hover:text-red-800 transition-colors shadow-sm"
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.9 }}
                        >
                          <Trash2 className="w-5 h-5" />
                        </motion.button>
                      </motion.div>
                    ))}
                  </div>
                </div>
              </section>
            )}

            {activeTab === 'postActions' && (
              <section>
                <h3 className="text-lg font-semibold text-gray-800 mb-4">Actions après génération du rapport</h3>
                <div className="space-y-4">
                  {config.postActions?.map((action) => (
                    <motion.div
                      key={action.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="flex flex-col sm:flex-row items-start sm:items-center space-y-2 sm:space-y-0 sm:space-x-4 bg-gray-50 p-4 rounded-lg shadow-sm border border-gray-200"
                    >
                      <span className="font-medium">
                        {action.type === 'download_pdf' ? 'Télécharger en PDF' : action.type === 'request_expertise' ? 'Demander une expertise' : action.type === 'email_report' ? 'Envoyer par e-mail' : 'Archiver'}
                      </span>
                      {action.type === 'download_pdf' && (
                        <select
                          className="p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                          value={action.config?.pdfTemplate || 'standard'}
                          onChange={(e) => handleUpdatePostAction(action.id, 'pdfTemplate', e.target.value)}
                        >
                          <option value="standard">Standard</option>
                          <option value="detailed">Détaillé</option>
                          <option value="custom">Personnalisé</option>
                        </select>
                      )}
                      {action.type === 'request_expertise' && (
                        <select
                          className="p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                          value={action.config?.expertiseType || 'basic'}
                          onChange={(e) => handleUpdatePostAction(action.id, 'expertiseType', e.target.value)}
                        >
                          <option value="basic">Basique</option>
                          <option value="advanced">Avancée</option>
                        </select>
                      )}
                      {action.type === 'email_report' && (
                        <input
                          className="p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                          value={action.config?.emailRecipients?.join(',') || ''}
                          onChange={(e) =>
                            handleUpdatePostAction(action.id, 'emailRecipients', e.target.value.split(',').map((s) => s.trim()))
                          }
                          placeholder="Destinataires (séparés par des virgules)"
                        />
                      )}
                      <motion.button
                        onClick={() => handleDeletePostAction(action.id)}
                        className="p-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 hover:text-red-800 transition-colors shadow-sm"
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                      >
                        <Trash2 className="w-5 h-5" />
                      </motion.button>
                    </motion.div>
                  ))}
                  <div className="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-4 bg-gray-50 p-4 rounded-lg">
                    <select
                      className="p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 w-full sm:w-1/3"
                      onChange={(e) => {}} // Sélection pour ajouter, mais handleAddPostAction gère l'ajout
                      defaultValue="download_pdf"
                    >
                      <option value="download_pdf">Télécharger en PDF</option>
                      <option value="request_expertise">Demander une expertise</option>
                      <option value="email_report">Envoyer par e-mail</option>
                      <option value="archive">Archiver</option>
                    </select>
                    <motion.button
                      onClick={handleAddPostAction}
                      className="px-4 py-2 bg-green-600 text-white rounded-lg flex items-center hover:bg-green-700 transition-colors shadow-md w-full sm:w-auto"
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      <PlusCircle className="w-5 h-5 mr-2" /> Ajouter
                    </motion.button>
                  </div>
                </div>
              </section>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Modale pour ajouter une variable */}
        {showAddVariableModal && (
          <motion.div
            className="fixed inset-0 z-60 overflow-scroll flex items-center justify-center bg-gray-200 bg-opacity-50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="bg-white h-screen overflow-scroll rounded-2xl shadow-2xl w-full max-w-2xl p-6"
              variants={variants}
              initial="hidden"
              animate="visible"
              exit="exit"
            >
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold text-gray-800">Ajouter une variable (calculée)</h3>
                <motion.button
                  onClick={() => setShowAddVariableModal(false)}
                  className="p-2 text-gray-600 hover:text-gray-800 rounded-full bg-gray-100 hover:bg-gray-200 transition-colors"
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                >
                  <X className="w-6 h-6" />
                </motion.button>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-gray-600">Nom de la variable</label>
                  <input
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    value={newVariable.name || ''}
                    onChange={(e) => setNewVariable({ ...newVariable, name: e.target.value })}
                    placeholder="Ex: TotalScore"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600">Type de variable</label>
                  <select
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    value={newVariable.type}
                    onChange={(e) => setNewVariable({ ...newVariable, type: e.target.value as Variable['type'], value: '' })}
                  >
                    <option value="standard">Standard (valeur fixe)</option>
                    <option value="calculated">Calculée (expression simple)</option>
                    <option value="function">Fonction (JS avancé avec fonctions Excel-like)</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600">Valeur / Expression</label>
                  {newVariable.type === 'standard' ? (
                    <input
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      value={newVariable.value || ''}
                      onChange={(e) => setNewVariable({ ...newVariable, value: e.target.value })}
                      placeholder="Ex: 100"
                    />
                  ) : (
                    <CodeMirror
                      value={newVariable.value || ''}
                      height="150px"
                      theme={dracula}
                      extensions={[javascript(), autocompletion({ override: [completions] })]}
                      onChange={(value) => setNewVariable({ ...newVariable, value })}
                      placeholder="Ex: sum(${section1}) + average(${Q1}, ${Q2})"
                      className="w-full border border-gray-300 rounded-lg"
                    />
                  )}
                </div>
                <div className="flex justify-end space-x-2">
                  <motion.button
                    onClick={() => setShowAddVariableModal(false)}
                    className="px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 transition-colors shadow-md"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    Annuler
                  </motion.button>
                  <motion.button
                    onClick={handleAddVariable}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg flex items-center hover:bg-green-700 transition-colors shadow-md"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <PlusCircle className="w-5 h-5 mr-2" /> Ajouter
                  </motion.button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}

        {/* Modale pour ajouter une donnée affichée */}
        {showAddDisplayedDataModal && (
          <motion.div
            className="fixed inset-0 z-60 overflow-scroll flex items-center justify-center bg-gray-200 bg-opacity-50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="bg-white h-screen overflow-scroll rounded-2xl shadow-2xl w-full max-w-2xl p-6"
              variants={variants}
              initial="hidden"
              animate="visible"
              exit="exit"
            >
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold text-gray-800">Ajouter une donnée affichée (avec style)</h3>
                <motion.button
                  onClick={() => setShowAddDisplayedDataModal(false)}
                  className="p-2 text-gray-600 hover:text-gray-800 rounded-full bg-gray-100 hover:bg-gray-200 transition-colors"
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                >
                  <X className="w-6 h-6" />
                </motion.button>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-gray-600">Nom de la donnée</label>
                  <input
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    value={newDisplayedData.name || ''}
                    onChange={(e) => setNewDisplayedData({ ...newDisplayedData, name: e.target.value })}
                    placeholder="Ex: ScoreFinal"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600">Référence (variable ou expression)</label>
                  <CodeMirror
                    value={newDisplayedData.reference || ''}
                    height="100px"
                    theme={dracula}
                    extensions={[javascript(), autocompletion({ override: [completions] })]}
                    onChange={(value) => setNewDisplayedData({ ...newDisplayedData, reference: value })}
                    placeholder="Ex: TotalScore ou sum(${Q1}, ${Q2})"
                    className="w-full border border-gray-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600">Format d’affichage</label>
                  <select
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    value={newDisplayedData.displayConfig?.format || 'table'}
                    onChange={(e) =>
                      setNewDisplayedData({
                        ...newDisplayedData,
                        displayConfig: { ...newDisplayedData.displayConfig, format: e.target.value as DataDisplayConfig['format'] },
                      })
                    }
                  >
                    <option value="table">Tableau</option>
                    <option value="shortText">Texte court</option>
                    <option value="longText">Texte long</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600">Couleur</label>
                  <input
                    type="color"
                    className="w-full p-2 border border-gray-300 rounded-lg"
                    value={newDisplayedData.displayConfig?.color || '#000000'}
                    onChange={(e) =>
                      setNewDisplayedData({
                        ...newDisplayedData,
                        displayConfig: { ...newDisplayedData.displayConfig, color: e.target.value },
                      })
                    }
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600">Taille de police</label>
                  <input
                    type="number"
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    value={newDisplayedData.displayConfig?.fontSize || 16}
                    onChange={(e) =>
                      setNewDisplayedData({
                        ...newDisplayedData,
                        displayConfig: { ...newDisplayedData.displayConfig, fontSize: Number(e.target.value) },
                      })
                    }
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600">Alignement du texte</label>
                  <select
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    value={newDisplayedData.displayConfig?.textAlign || 'left'}
                    onChange={(e) =>
                      setNewDisplayedData({
                        ...newDisplayedData,
                        displayConfig: { ...newDisplayedData.displayConfig, textAlign: e.target.value as DataDisplayConfig['textAlign'] },
                      })
                    }
                  >
                    <option value="left">Gauche</option>
                    <option value="center">Centre</option>
                    <option value="right">Droite</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600">Rayon de bordure</label>
                  <input
                    type="number"
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    value={newDisplayedData.displayConfig?.borderRadius || 0}
                    onChange={(e) =>
                      setNewDisplayedData({
                        ...newDisplayedData,
                        displayConfig: { ...newDisplayedData.displayConfig, borderRadius: Number(e.target.value) },
                      })
                    }
                  />
                </div>
                <div className="flex justify-end space-x-2">
                  <motion.button
                    onClick={() => setShowAddDisplayedDataModal(false)}
                    className="px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 transition-colors shadow-md"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    Annuler
                  </motion.button>
                  <motion.button
                    onClick={handleAddDisplayedData}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg flex items-center hover:bg-green-700 transition-colors shadow-md"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <PlusCircle className="w-5 h-5 mr-2" /> Ajouter
                  </motion.button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}

        {/* Boutons d’action */}
        <div className="flex justify-end space-x-2 mt-6">
          <motion.button
            onClick={onCancel}
            className="px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 transition-colors shadow-md"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            Annuler
          </motion.button>
          <motion.button
            onClick={handleSave}
            className="px-4 py-2 bg-green-600 text-white rounded-lg flex items-center hover:bg-green-700 transition-colors shadow-md"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <Save className="w-5 h-5 mr-2" /> Sauvegarder
          </motion.button>
        </div>
      </motion.div>
    </motion.div>
  );
}