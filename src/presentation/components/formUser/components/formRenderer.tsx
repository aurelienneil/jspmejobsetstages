'use client';

import React, { useState } from 'react';
import BuilderPanel, { Section } from '../../FormBuilder/BuiderPanel';
import { motion } from 'framer-motion';
import { ExtendedQuestion } from '../../FormBuilder/types';

interface FormRendererProps {
  sections: Section[];
  onSubmit: (answers: Record<string, any>) => void;
  defaultLanguage?: string;
}

const FormRenderer: React.FC<FormRendererProps> = ({ sections, onSubmit, defaultLanguage = 'fr' }) => {
  // Stocke les réponses des utilisateurs
  const [answers, setAnswers] = useState<Record<string, any>>({});
  /** Met à jour une réponse dans l'état */
  const handleAnswerChange = (questionId: string, value: any) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  };
  /** Rendu récursif des sections et questions */
  const renderQuestionInput = (q: ExtendedQuestion) => {
  switch (q.type) {
    case "text":
      return (
        <input
          type="text"
          value={answers[q.id] || ""}
          onChange={(e) => handleAnswerChange(q.id, e.target.value)}
          className="mt-2 p-2 border border-gray-300 rounded-md w-full"
        />
      );
    case "number":
      return (
        <input
          type="number"
          value={answers[q.id] || ""}
          onChange={(e) => handleAnswerChange(q.id, e.target.value)}
          className="mt-2 p-2 border border-gray-300 rounded-md w-full"
        />
      );
    case "textarea":
      return (
        <textarea
          value={answers[q.id] || ""}
          onChange={(e) => handleAnswerChange(q.id, e.target.value)}
          className="mt-2 p-2 border border-gray-300 rounded-md w-full"
        />
      );
    case "select":
      return (
        <select
          value={answers[q.id] || ""}
          onChange={(e) => handleAnswerChange(q.id, e.target.value)}
          className="mt-2 p-2 border border-gray-300 rounded-md w-full"
        >
          {q.choices?.map((c) => (
            <option key={c.value} value={c.value}>{c.label}</option>
          ))}
        </select>
      );
    case "checkbox":
      return (
        <div className="flex flex-col mt-2">
          {q.choices?.map((c) => (
            <label key={c.value} className="inline-flex items-center">
              <input
                type="checkbox"
                checked={answers[q.id]?.includes(c.value) || false}
                onChange={(e) => {
                  const prev = answers[q.id] || [];
                  if (e.target.checked) {
                    handleAnswerChange(q.id, [...prev, c.value]);
                  } else {
                    handleAnswerChange(q.id, prev.filter((v: any) => v !== c.value));
                  }
                }}
                className="mr-2"
              />
              {c.label}
            </label>
          ))}
        </div>
      );
    // Ajouter d'autres types ici : radio, date, etc.
    default:
      return null;
  }
};

  const renderSection = (section: Section) => {
    const sectionTitle = section.translations?.[defaultLanguage]?.title || section.title;
    const sectionDescription = section.translations?.[defaultLanguage]?.description || section.description;

    return (
      <motion.div
        key={section.id}
        className={`border border-gray-200 rounded-md p-4 bg-white shadow-sm mb-4`}
      >
        <h3 style={{ fontSize: section.style?.titleFontSize, color: section.style?.titleColor, textAlign: section.style?.textAlign || 'left' }}>
          {sectionTitle}
        </h3>
        {sectionDescription && (
          <p style={{ fontSize: section.style?.descriptionFontSize, color: section.style?.descriptionColor, textAlign: section.style?.textAlign || 'left' }}>
            {sectionDescription}
          </p>
        )}

        {/* Questions */}
{section.questions.map((q: ExtendedQuestion) => (
  <div key={q.id} className="mb-4">
    {/* Affichage de la question */}
    <label className="block font-semibold mb-1">
      {q.translations?.[defaultLanguage]?.label || q.label || "Question"}
    </label>

    {/* Input pour collecter les réponses */}
    {renderQuestionInput(q)}
  </div>
))}


        {/* Sous-sections */}
        {section.subSections && section.subSections.map((sub) => renderSection(sub))}
      </motion.div>
    );
  };

  /** Soumission globale du formulaire */
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(answers);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {sections.map((section) => renderSection(section))}
      <button
        type="submit"
        className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
      >
        Soumettre
      </button>
    </form>
  );
};

export default FormRenderer;
