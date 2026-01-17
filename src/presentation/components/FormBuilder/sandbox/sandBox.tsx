// @ts-nocheck
'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Play } from 'lucide-react';
import { executeScript } from './engine';
import { ReportEngine } from '../reportEngine';
import { ExtendedQuestion, Section, ReportConfig } from '../types';

// ---------------------------------------------------------------------------
// 🧠 Form Renderer avec logique requireIf + showIf
// ---------------------------------------------------------------------------
function FormRenderer({
  sections,
  onAnswer,
  responses,
}: {
  sections: Section[];
  onAnswer: (k: string, v: any) => void;
  responses: Record<string, any>;
}) {
  const [visibleMap, setVisibleMap] = useState<Record<string, boolean>>({});
  const [requiredMap, setRequiredMap] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const updateLogic = async () => {
      const newVisible: Record<string, boolean> = {};
      const newRequired: Record<string, boolean> = {};

      for (const section of sections) {
        for (const q of section.questions) {
          if (q.logic?.showIf) {
            try {
              const res = await executeScript(q.logic.showIf, { responses });
              newVisible[q.id] = !!res?.returnValue;
            } catch {
              newVisible[q.id] = true;
            }
          } else {
            newVisible[q.id] = true;
          }

          if (q.logic?.hideIf) {
            try {
              const res = await executeScript(q.logic.hideIf, { responses });
              newRequired[q.id] = !!res?.returnValue;
            } catch {
              newRequired[q.id] = !!q.validation?.required;
            }
          } else {
            newRequired[q.id] = !!q.validation?.required;
          }
        }
      }

      setVisibleMap(newVisible);
      setRequiredMap(newRequired);
    };

    updateLogic();
  }, [responses, sections]);

  return (
    <div className="space-y-8">
      {sections.map((section) => (
        <div key={section.id} className="space-y-6">
          <h3 className="text-lg font-semibold text-gray-800">{section.title}</h3>
          {section.description && (
            <p className="text-sm text-gray-500">{section.description}</p>
          )}
          <div className="space-y-4">
            {section.questions.map((q) =>
              visibleMap[q.id] ? (
                <QuestionCard key={q.id}>
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700">
                      {q.questionNumber}. {q.label}
                      {requiredMap[q.id] && (
                        <span className="text-red-500 ml-1">*</span>
                      )}
                    </label>
                    <QuestionInput
                      question={q}
                      value={responses[`Q${q.questionNumber}`]}
                      onAnswer={onAnswer}
                    />
                  </div>
                </QuestionCard>
              ) : null
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// 🎛 Question Input
// ---------------------------------------------------------------------------
function QuestionInput({
  question,
  value,
  onAnswer,
}: {
  question: ExtendedQuestion;
  value: any;
  onAnswer: (k: string, v: any) => void;
}) {
  const key = `Q${question.questionNumber}`;
  const base =
    'w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none';

  switch (question.type) {
    case 'text':
    case 'password':
    case 'date':
    case 'email':
      return (
        <input
          type={question.type}
          value={value || ''}
          placeholder={question.placeholder ?? ''}
          className={base}
          onChange={(e) => onAnswer(key, e.target.value)}
        />
      );

    case 'number':
      return (
        <input
          type="number"
          value={value || ''}
          className={base}
          onChange={(e) => onAnswer(key, parseFloat(e.target.value))}
        />
      );

    case 'textarea':
      return (
        <textarea
          value={value || ''}
          placeholder={question.placeholder ?? ''}
          className={`${base} resize-none`}
          rows={4}
          onChange={(e) => onAnswer(key, e.target.value)}
        />
      );

    case 'select':
      return (
        <select
          className={base}
          value={value || ''}
          onChange={(e) => onAnswer(key, e.target.value)}
        >
          <option value="">Sélectionnez...</option>
          {(question.choices || []).map((c) => (
            <option key={c.id} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
      );

    case 'checkboxes':
      const arrValue = Array.isArray(value) ? value : [];
      return (
        <div className="space-y-2">
          {(question.choices || []).map((c) => (
            <label key={c.id} className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={arrValue.includes(c.value)}
                onChange={(e) => {
                  const newVal = e.target.checked
                    ? [...arrValue, c.value]
                    : arrValue.filter((v) => v !== c.value);
                  onAnswer(key, newVal);
                }}
              />
              <span>{c.label}</span>
            </label>
          ))}
        </div>
      );

    default:
      return (
        <input
          type="text"
          placeholder="Réponse..."
          className={base}
          onChange={(e) => onAnswer(key, e.target.value)}
        />
      );
  }
}

// ---------------------------------------------------------------------------
// 🎨 Question Card (effet doux)
// ---------------------------------------------------------------------------
function QuestionCard({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      whileHover={{ scale: 1.01 }}
      transition={{ duration: 0.2 }}
      className="bg-white p-4 rounded-xl shadow-sm hover:shadow-md transition"
    >
      {children}
    </motion.div>
  );
}

// ---------------------------------------------------------------------------
// 🧩 MAIN SANDBOX AVEC ReportEngine
// ---------------------------------------------------------------------------
export default function Sandbox({
  initialSections = [],
  initialReportConfig,
}: {
  initialSections: Section[];
  initialReportConfig: ReportConfig;
}) {
  const [responses, setResponses] = useState<Record<string, any>>({});
  const [reportResult, setReportResult] = useState<any>(null);

  const handleAnswer = (key: string, value: any) => {
    setResponses((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = () => {
    const result = ReportEngine(initialSections, initialReportConfig, responses);
    setReportResult(result);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-50 to-emerald-50 p-10">
      <div className="max-w-5xl mx-auto space-y-10">
        <h1 className="text-3xl font-bold text-gray-800 text-center">
          🧩 Formulaire interactif — ReportEngine intégré
        </h1>

        {!reportResult ? (
          <>
            <FormRenderer
              sections={initialSections}
              onAnswer={handleAnswer}
              responses={responses}
            />
            <div className="flex justify-center gap-4 mt-8">
              <button
                onClick={() => setResponses({})}
                className="px-6 py-2 rounded-lg bg-gray-100 hover:bg-gray-200 transition"
              >
                Réinitialiser
              </button>
              <button
                onClick={handleSubmit}
                className="px-6 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition flex items-center gap-2"
              >
                <Play className="w-4 h-4" /> Générer le rapport
              </button>
            </div>
          </>
        ) : (
          <ReportOutput result={reportResult} />
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 📊 Rendu des résultats du ReportEngine
// ---------------------------------------------------------------------------
function ReportOutput({ result }: { result: any }) {
  return (
    <div className="bg-white p-8 rounded-2xl shadow-lg space-y-6">
      <h2 className="text-2xl font-semibold text-gray-800 text-center">
        📊 Résultats du ReportEngine
      </h2>

      <div className="grid grid-cols-2 gap-6">
        <div>
          <h3 className="text-lg font-bold mb-2 text-blue-700">🔢 Variables</h3>
          <ul className="space-y-1 text-sm">
            {Object.entries(result.variables).map(([k, v]) => (
              <li key={k}>
                <strong>{k}</strong>: {JSON.stringify(v)}
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-lg font-bold mb-2 text-green-700">📈 Données affichées</h3>
          <ul className="space-y-1 text-sm">
            {Object.entries(result.displayedData).map(([k, v]) => (
              <li key={k}>
                <strong>{k}</strong>: {JSON.stringify(v)}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {result.errors.length > 0 && (
        <div className="bg-red-50 border border-red-200 text-red-600 p-4 rounded-lg mt-6">
          <h4 className="font-semibold mb-1">⚠️ Erreurs :</h4>
          <ul className="list-disc list-inside">
            {result.errors.map((err: string, i: number) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
