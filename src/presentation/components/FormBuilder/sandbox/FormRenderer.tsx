// @ts-nocheck
'use client';

import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ExtendedQuestion } from '../types';
import { executeScript } from './engine';
export interface Section {
  id: string;
  title: string;
  description?: string;
  questions: ExtendedQuestion[];
  subSections?: Section[];
  parentSectionId?: string | null;
  level: number; // Niveau d'imbrication (0 pour section principale)
  translations?: { [key: string]: { title: string; description?: string } }; // Support des traductions
  style?: {
    titleFontSize?: number;
    titleColor?: string;
    descriptionFontSize?: number;
    descriptionColor?: string;
    textAlign?: 'left' | 'center' | 'right';
  }; // Styles génériques limités pour titres et descriptions
}
interface FormRendererProps {
  sections: Section[];
  onSubmit: (responses: Record<string, any>) => void;
}

export default function FormRenderer({ sections, onSubmit }: FormRendererProps) {
  const [responses, setResponses] = useState<Record<string, any>>({});
  const [currentSectionIndex, setCurrentSectionIndex] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [visibleMap, setVisibleMap] = useState<Record<string, boolean>>({});
  const [showHelp, setShowHelp] = useState<Record<string, boolean>>({});
  const [showInitialGuide, setShowInitialGuide] = useState(true);
  const [showSummary, setShowSummary] = useState(false);

  // Flatten questions for visibility and jump logic
  const flatQuestions = useMemo(() => {
    const flatten = (secs: Section[]): ExtendedQuestion[] => {
      return secs.flatMap((s) => [
        ...s.questions.map((q) => ({ ...q, sectionId: s.id })),
        ...(s.subSections ? flatten(s.subSections) : []),
      ]);
    };
    return flatten(sections);
  }, [sections]);

  const currentSection = sections[currentSectionIndex];

  // Initialize help toggles for current section's questions
  useEffect(() => {
    if (currentSection) {
      const helpInit = currentSection.questions.reduce((acc, q) => ({ ...acc, [q.id]: false }), {});
      setShowHelp(helpInit);
    }
  }, [currentSectionIndex, currentSection]);

  // Calculate visibility dynamically
  useEffect(() => {
    const updateVisibility = async () => {
      const newMap: Record<string, boolean> = {};
      for (const q of flatQuestions) {
        if (q.logic?.showIf) {
          try {
            const res = await executeScript(q.logic.showIf, { responses });
            newMap[q.id] = !!res?.returnValue;
          } catch {
            newMap[q.id] = true;
          }
        } else {
          newMap[q.id] = true;
        }
      }
      setVisibleMap(newMap);
    };
    updateVisibility();
  }, [responses, flatQuestions]);

  const handleChange = (key: string, value: any) => {
    setResponses((prev) => ({ ...prev, [key]: value }));
  };

  const handleHelpToggle = (field: string) => {
    setShowHelp((prev) => ({ ...prev, [field]: !prev[field] }));
  };

  const validateCurrentSection = () => {
    let valid = true;
    const sectionQuestions = currentSection.questions.filter((q) => visibleMap[q.id]);
    for (const q of sectionQuestions) {
      if (q.validation?.required && !responses[q.key]) {
        setErrors((prev) => ({
          ...prev,
          [q.key]: q.translations?.['fr']?.errorMessage || 'Ce champ est requis',
        }));
        valid = false;
      } else {
        setErrors((prev) => ({ ...prev, [q.key]: '' }));
      }
    }
    return valid;
  };

  const handleNext = () => {
    if (!validateCurrentSection()) return;

    // Jump Logic: Check for jumps in current questions
    for (const q of currentSection.questions) {
      if (q.logic?.jumpTo) {
        const jumpTarget = q.logic.jumpTo;
        const targetIndex = sections.findIndex((s) => s.id === jumpTarget); // Assume jumpTo is section id for simplicity
        if (targetIndex !== -1) {
          setCurrentSectionIndex(targetIndex);
          return;
        }
      }
    }

    if (currentSectionIndex < sections.length - 1) {
      setCurrentSectionIndex((i) => i + 1);
    } else {
      setShowSummary(true);
    }
  };

  const handleBack = () => {
    if (currentSectionIndex > 0) setCurrentSectionIndex((i) => i - 1);
  };

  const renderQuestion = (q: ExtendedQuestion) => {
    const value = responses[q.key] ?? (q.type === 'checkboxes' || q.type === 'multiselect' ? [] : '');
    const baseStyle = {
      fontFamily: q.style?.fontFamily ?? 'Inter',
      fontSize: `${q.style?.fontSize ?? 16}px`,
      color: q.style?.color ?? '#000',
      backgroundColor: q.style?.backgroundColor ?? '#fff',
      borderRadius: `${q.style?.borderRadius ?? 8}px`,
      borderWidth: `${q.style?.borderWidth ?? 1}px`,
      borderColor: q.style?.borderColor ?? '#d1d5db',
      width: q.style?.inputWidth ?? '100%',
      padding: `${q.style?.padding ?? 12}px`,
      animation: q.style?.animation ?? 'fadeIn 0.3s ease-in',
    } as React.CSSProperties;

    const inputClass = "w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500";

    switch (q.type) {
      case 'text':
      case 'email':
      case 'password':
      case 'color':
      case 'time':
      case 'week':
      case 'month':
      case 'datetime-local':
      case 'barcode':
      case 'location':
      case 'tagsInput':
      case 'calculation': // Read-only for calculation
        return (
          <input
            type={q.type === 'calculation' ? 'text' : q.type}
            placeholder={q.translations?.['fr']?.placeholder ?? ''}
            value={q.type === 'calculation' ? 'Calculated value' : value} // Simulate calculation
            onChange={(e) => q.type !== 'calculation' && handleChange(q.key, e.target.value)}
            style={baseStyle}
            className={inputClass}
            readOnly={q.type === 'calculation'}
          />
        );
      case 'textarea':
      case 'codeEditor':
        return (
          <textarea
            placeholder={q.translations?.['fr']?.placeholder ?? ''}
            value={value}
            onChange={(e) => handleChange(q.key, e.target.value)}
            style={baseStyle}
            className={inputClass + " resize-y"}
            rows={q.rows || 4}
          />
        );
      case 'number':
      case 'range':
        return (
          <input
            type={q.type}
            placeholder={q.translations?.['fr']?.placeholder ?? ''}
            value={value}
            onChange={(e) => handleChange(q.key, e.target.value)}
            min={q.numberOptions?.min}
            max={q.numberOptions?.max}
            step={q.numberOptions?.step}
            style={baseStyle}
            className={inputClass}
          />
        );
      case 'date':
        return (
          <input
            type="date"
            value={value}
            onChange={(e) => handleChange(q.key, e.target.value)}
            min={q.dateConstraints?.minDate}
            max={q.dateConstraints?.maxDate}
            style={baseStyle}
            className={inputClass}
          />
        );
      case 'select':
        return (
          <select
            value={value}
            onChange={(e) => handleChange(q.key, e.target.value)}
            style={baseStyle}
            className={inputClass}
          >
            <option value="">Sélectionnez...</option>
            {q.choices?.map((c) => (
              <option key={c.id} value={c.value}>
                {c.translations?.['fr']?.label ?? c.label}
              </option>
            ))}
          </select>
        );
      case 'multiselect':
        return (
          <select
            multiple
            value={value}
            onChange={(e) => handleChange(q.key, Array.from(e.target.selectedOptions, (option) => option.value))}
            style={baseStyle}
            className={inputClass}
          >
            {q.choices?.map((c) => (
              <option key={c.id} value={c.value}>
                {c.translations?.['fr']?.label ?? c.label}
              </option>
            ))}
          </select>
        );
      case 'radio':
        return (
          <div className="space-y-2">
            {q.choices?.map((c) => (
              <label key={c.id} className="flex items-center gap-2">
                <input
                  type="radio"
                  checked={value === c.value}
                  onChange={() => handleChange(q.key, c.value)}
                />
                {c.translations?.['fr']?.label ?? c.label}
              </label>
            ))}
          </div>
        );
      case 'checkboxes':
      case 'boolean':
        const arr = Array.isArray(value) ? value : [];
        const choices = q.type === 'boolean' ? [{ id: 'bool', value: 'yes', label: 'Oui' }] : q.choices || [];
        return (
          <div className="space-y-2">
            {choices.map((c) => (
              <label key={c.id} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={arr.includes(c.value)}
                  onChange={(e) => {
                    const newArr = e.target.checked ? [...arr, c.value] : arr.filter((v) => v !== c.value);
                    handleChange(q.key, newArr);
                  }}
                />
                {c.translations?.['fr']?.label ?? c.label}
              </label>
            ))}
          </div>
        );
      case 'file':
      case 'image':
      case 'photoCapture':
      case 'videoCapture':
      case 'audioRecord':
        return (
          <input
            type="file"
            accept={q.type === 'image' || q.type === 'photoCapture' ? 'image/*' : q.type === 'videoCapture' ? 'video/*' : q.type === 'audioRecord' ? 'audio/*' : '*'}
            onChange={(e) => handleChange(q.key, e.target.files?.[0])}
            style={baseStyle}
            className={inputClass}
          />
        );
      case 'signature':
        return (
          <div style={baseStyle} className="border border-gray-300 rounded-md p-4">
            <p>Zone de signature (utilisez un outil de dessin)</p> {/* Placeholder pour canvas en prod */}
          </div>
        );
      case 'rating':
        return (
          <div className="flex gap-2">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                onClick={() => handleChange(q.key, n)}
                className={`p-2 rounded-full ${n <= value ? 'bg-yellow-400 text-white' : 'bg-gray-200'}`}
              >
                {n}★
              </button>
            ))}
          </div>
        );
      case 'matrix':
      case 'table':
        return (
          <div style={baseStyle} className="border border-gray-300 rounded-md p-4">
            <p>Preview matrice/table (configurable en prod)</p>
          </div>
        );
      case 'ranking':
        return (
          <div style={baseStyle} className="space-y-2">
            <p>Ranking items (drag & drop en prod)</p>
          </div>
        );
      case 'captcha':
        return (
          <div style={baseStyle} className="border border-gray-300 rounded-md p-4">
            <p>CAPTCHA (intégration en prod)</p>
          </div>
        );
      case 'custom':
        return (
          <div style={baseStyle} className="border border-gray-300 rounded-md p-4">
            <p>Composant custom</p>
          </div>
        );
      default:
        return null;
    }
  };

  const renderSectionContent = (section: Section) => {
    const sectionStyleApplied: React.CSSProperties = {
      textAlign: section.style?.textAlign || 'left',
    };
    const visibleQuestions = section.questions.filter((q) => visibleMap[q.id]);

    return (
      <div style={sectionStyleApplied}>
        <h2
          className="text-2xl font-semibold text-gray-900 mb-6 border-b pb-2"
          style={{
            fontSize: `${section.style?.titleFontSize || 24}px`,
            color: section.style?.titleColor || '#000000',
          }}
        >
          {section.translations?.['fr']?.title || section.title}
        </h2>
        {section.translations?.['fr']?.description && (
          <p
            className="text-lg text-gray-600 mb-6"
            style={{
              fontSize: `${section.style?.descriptionFontSize || 16}px`,
              color: section.style?.descriptionColor || '#666666',
            }}
          >
            {section.translations?.['fr']?.description}
          </p>
        )}
        {visibleQuestions.map((q) => (
          <div key={q.id} className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {q.translations?.['fr']?.label || q.label}
              <button
                onClick={() => handleHelpToggle(q.id)}
                className="ml-2 text-blue-600 hover:text-blue-800 rounded-full w-6 h-6 flex items-center justify-center bg-gray-200 hover:bg-gray-300"
              >
                ?
              </button>
            </label>
            {renderQuestion(q)}
            <AnimatePresence>
              {showHelp[q.id] && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="mt-2 p-3 bg-blue-50 text-gray-700 rounded-md"
                >
                  {q.translations?.['fr']?.help || q.help || 'Aide non disponible'}
                </motion.div>
              )}
            </AnimatePresence>
            {errors[q.key] && <p className="text-xs text-red-500 mt-1">{errors[q.key]}</p>}
          </div>
        ))}
        {section.subSections && section.subSections.map((sub) => renderSectionContent(sub))}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-100 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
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
                  Bienvenue dans le formulaire !
                </h2>
                <p className="text-gray-600">
                  Cliquez sur les boutons (?) pour obtenir des explications ou exemples.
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

        {/* Formulaire par section */}
        <AnimatePresence mode="wait">
          {!showSummary && currentSection && (
            <motion.div
              key={currentSection.id}
              initial={{ opacity: 0, x: 300 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -300 }}
              transition={{ duration: 0.3 }}
              className="bg-white shadow-lg rounded-xl p-6"
            >
              {renderSectionContent(currentSection)}
              <div className="flex justify-between mt-6">
                {currentSectionIndex > 0 && (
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
                  {currentSectionIndex < sections.length - 1 ? 'Suivant' : 'Terminer'}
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
              <h2 className="text-2xl font-semibold text-gray-900 mb-6">Récapitulatif des réponses</h2>
              <ul className="list-disc pl-5 space-y-2">
                {flatQuestions.map((q) => (
                  <li key={q.id}>
                    <strong>{q.translations?.['fr']?.label || q.label} :</strong> {JSON.stringify(responses[q.key])}
                  </li>
                ))}
              </ul>
              <button
                onClick={() => onSubmit(responses)}
                className="mt-6 w-full py-2.5 px-4 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                Soumettre
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}