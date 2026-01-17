'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { PlayCircle, Loader2 } from 'lucide-react';
import { executeScript } from '../sandbox/engine'; // Moteur d'exécution sécurisé importé
import { ExtendedQuestion} from '../types'; // Types importés depuis BuilderPanel/ReportManager
import QuestionField from './QuestionField';
import Loader from './loader';

// Types étendus pour inclure les nouveaux aspects
interface TranslationMap {
  label?: string;
  title?: string;
  subtitle?: string; // Ajout pour sous-titres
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
/**
 * 🧩 Page de remplissage du formulaire
 * - Affiche les questions issues du QuestionEditor
 * - Applique les règles showIf / requiredIf
 * - Soumet les réponses (avec loader)
 * - Après soumission, exécute les configs de ReportManager via engine.ts pour générer le rapport
 */

export default function FormPage({
  sections = [],
  reportConfig, // Config du rapport importée depuis BuilderPanel
}: {
  sections: Section[];
  reportConfig: ReportConfig;
}) {
  const [responses, setResponses] = useState<Record<string, any>>({});
  const [visibleQuestions, setVisibleQuestions] = useState<Record<string, boolean>>({});
  const [submitting, setSubmitting] = useState(false);
  const [reportGenerated, setReportGenerated] = useState(false);
  const [calculatedVariables, setCalculatedVariables] = useState<Record<string, any>>({});
  const [displayedResults, setDisplayedResults] = useState<Record<string, any>>({});

  // 🧠 Gestion de la logique de visibilité (showIf)
  useEffect(() => {
    const evaluateVisibility = async () => {
      const vis: Record<string, boolean> = {};

      for (const section of sections) {
        for (const q of section.questions) {
          if (q.logic?.showIf) {
            const res = await executeScript(q.logic.showIf, { responses });
            vis[q.id] = !!res?.returnValue;
          } else {
            vis[q.id] = true;
          }
        }
      }
      setVisibleQuestions(vis);
    };
    evaluateVisibility();
  }, [responses, sections]);

  // 📩 Mise à jour des réponses
  const handleAnswer = (key: string, value: any) => {
    setResponses((prev) => ({ ...prev, [key]: value }));
  };

  // 🚀 Soumission et génération du rapport via engine.ts
  const handleSubmit = async () => {
    setSubmitting(true);

    try {
      // 1. Calculer les variables définies dans ReportManager
      const vars: Record<string, any> = {};
      for (const variable of reportConfig.variables) {
        const expr = variable.value.replace(/\$\{Q(\d+)\}/g, (_, num) => responses[`Q${num}`] ?? 0);
        const res = await executeScript(expr, { ...vars, responses });
        if (!res.success) {
          console.error(`Erreur dans variable ${variable.name}: ${res.error}`);
          continue;
        }
        vars[variable.name] = res.returnValue;
      }
      setCalculatedVariables(vars);

      // 2. Calculer les données affichées (références à variables ou expressions)
      const displays: Record<string, any> = {};
      for (const data of reportConfig.displayedData) {
        const ref = data.reference.replace(/\$\{Q(\d+)\}/g, (_, num) => responses[`Q${num}`] ?? 0);
        const res = await executeScript(ref, { ...vars, responses });
        if (!res.success) {
          console.error(`Erreur dans donnée affichée ${data.name}: ${res.error}`);
          continue;
        }
        displays[data.name] = res.returnValue;
      }
      setDisplayedResults(displays);

      // Simulation d'attente pour le loader (ou appel API réel si besoin)
      await new Promise((r) => setTimeout(r, 2000));
      console.log('Réponses soumises ✅', responses);
      console.log('Variables calculées ✅', vars);
      console.log('Données affichées ✅', displays);

      setReportGenerated(true); // Afficher le rapport après calcul
    } catch (err) {
      console.error('Erreur lors de la soumission :', err);
      alert('Une erreur est survenue lors de la génération du rapport.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-50 to-emerald-50 py-10">
      <div className="max-w-4xl mx-auto bg-white p-8 rounded-2xl shadow-xl">
        {!reportGenerated ? (
          <>
            <motion.h1
              className="text-3xl font-bold text-center mb-10"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
            >
              🧾 Remplir le questionnaire
            </motion.h1>

            {/* Corps du formulaire */}
            <div className="space-y-10">
              {sections.map((section) => (
                <div key={section.id}>
                  <h2 className="text-xl font-semibold mb-2">{section.title}</h2>
                  {section.description && (
                    <p className="text-sm text-gray-500 mb-4">{section.description}</p>
                  )}

                  <div className="space-y-6">
                    {section.questions.map((q) =>
                      visibleQuestions[q.id] ? (
                        <QuestionField
                          key={q.id}
                          question={q}
                          value={responses[`Q${q.questionNumber}`]}
                          onAnswer={(v) => handleAnswer(`Q${q.questionNumber}`, v)}
                        />
                      ) : null
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Bouton Soumettre */}
            <div className="mt-10 text-center">
              <motion.button
                onClick={handleSubmit}
                disabled={submitting}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white font-semibold rounded-xl shadow hover:bg-blue-700 mx-auto"
              >
                {submitting ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <PlayCircle className="w-5 h-5" />
                )}
                {submitting ? 'Soumission...' : 'Soumettre'}
              </motion.button>
            </div>
          </>
        ) : (
          <>
            <motion.h1
              className="text-3xl font-bold text-center mb-10"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
            >
              📊 Rapport généré
            </motion.h1>

            {/* Affichage du rapport basé sur ReportManager configs */}
            <div className="space-y-8">
              {reportConfig.displayedData.map((data) => (
                <motion.div
                  key={data.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                  className="p-4 bg-gray-50 rounded-xl shadow-sm"
                  style={{
                    color: data.displayConfig.color,
                    fontSize: `${data.displayConfig.fontSize}px`,
                    textAlign: data.displayConfig.textAlign,
                    borderRadius: `${data.displayConfig.borderRadius}px`,
                  }}
                >
                  <h3 className="text-lg font-semibold mb-2">{data.name}</h3>
                  <p className="text-sm text-gray-600">Référence : {data.reference}</p>
                  {data.displayConfig.format === 'graph' ? (
                    <p className="text-sm text-gray-500">Gestion des graphiques non disponible pour le moment.</p>
                  ) : (
                    <div className={data.displayConfig.format === 'table' ? 'overflow-x-auto' : ''}>
                      {data.displayConfig.format === 'table' ? (
                        <table className="w-full border-collapse">
                          <tbody>
                            <tr>
                              <td className="border p-2 font-medium">Valeur</td>
                              <td className="border p-2">{displayedResults[data.name]}</td>
                            </tr>
                          </tbody>
                        </table>
                      ) : (
                        <p className={data.displayConfig.format === 'longText' ? 'whitespace-pre-wrap' : 'truncate'}>
                          {displayedResults[data.name]}
                        </p>
                      )}
                    </div>
                  )}
                </motion.div>
              ))}
            </div>
          </>
        )}

        {/* Loader en surcouche */}
        <AnimatePresence>{submitting && <Loader />}</AnimatePresence>
      </div>
    </div>
  );
}