'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { ExtendedQuestion } from '../types';

interface QuestionFieldProps {
  question: ExtendedQuestion;
  value: any;
  onAnswer: (value: any) => void;
}

/**
 * 🎯 QuestionField
 * Rend une question individuelle avec le style, la validation et le type approprié.
 * Inspiré de l’UI Google Forms.
 */
export default function QuestionField({
  question,
  value,
  onAnswer,
}: QuestionFieldProps) {
  const t = question.translations?.['fr'] || {};
  const isRequired = !!question.validation?.required;
  const label = t.label || question.label;
  const placeholder = t.placeholder || question.placeholder || '';
  const description = t.description || question.description || '';

  const style: React.CSSProperties = {
    fontFamily: question.style?.fontFamily ?? 'Inter, sans-serif',
    fontSize: `${question.style?.fontSize ?? 16}px`,
    color: question.style?.color ?? '#111',
    backgroundColor: question.style?.backgroundColor ?? '#fff',
    borderRadius: question.style?.borderRadius ?? 10,
    borderWidth: question.style?.borderWidth ?? 1,
    borderColor: question.style?.borderColor ?? '#d1d5db',
    padding: question.style?.padding ?? 12,
    width: question.style?.inputWidth ?? '100%',
  };
  // Gestion des types de champs
  const renderInput = () => {
    switch (question.type) {
      case 'text':
      case 'email':
      case 'password':
      case 'date':
      case 'time':
      case 'number':
        return (
          <input
            type={question.type}
            value={value || ''}
            placeholder={placeholder}
            style={style}
            required={isRequired}
            min={question.numberOptions?.min ?? undefined}
            max={question.numberOptions?.max ?? undefined}
            step={question.numberOptions?.step ?? undefined}
            onChange={(e) => onAnswer(e.target.value)}
            className="border focus:ring-2 focus:ring-blue-500 outline-none"
          />
        );

      case 'textarea':
        return (
          <textarea
            rows={question.rows ?? 3}
            value={value || ''}
            placeholder={placeholder}
            style={style}
            required={isRequired}
            onChange={(e) => onAnswer(e.target.value)}
            className="border resize-none focus:ring-2 focus:ring-blue-500 outline-none"
          />
        );

      case 'select':
      case 'radio':
        return (
          <select
            value={value || ''}
            onChange={(e) => onAnswer(e.target.value)}
            style={style}
            required={isRequired}
            className="border focus:ring-2 focus:ring-blue-500 outline-none"
          >
            <option value="">Sélectionnez...</option>
            {(question.choices || []).map((choice) => (
              <option key={choice.id} value={choice.value}>
                {choice.translations?.['fr']?.label ?? choice.label}
              </option>
            ))}
          </select>
        );

      case 'checkboxes':
      case 'multiselect': {
        const arr = Array.isArray(value) ? value : [];
        return (
          <div className="space-y-2">
            {(question.choices || []).map((choice) => (
              <label
                key={choice.id}
                className="flex items-center gap-2 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={arr.includes(choice.value)}
                  onChange={(e) => {
                    const newArr = e.target.checked
                      ? [...arr, choice.value]
                      : arr.filter((v) => v !== choice.value);
                    onAnswer(newArr);
                  }}
                />
                {choice.translations?.['fr']?.label ?? choice.label}
              </label>
            ))}
          </div>
        );
      }

      case 'boolean':
        return (
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={!!value}
              onChange={(e) => onAnswer(e.target.checked)}
            />
            <span>Oui</span>
          </label>
        );

      case 'rating':
        return (
          <div className="flex gap-2">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => onAnswer(n)}
                className={`px-3 py-1 rounded-full transition ${
                  n <= (value || 0)
                    ? 'bg-yellow-400 text-white'
                    : 'bg-gray-100 hover:bg-gray-200'
                }`}
              >
                {n}★
              </button>
            ))}
          </div>
        );

      default:
        return (
          <input
            type="text"
            value={value || ''}
            placeholder={placeholder}
            style={style}
            onChange={(e) => onAnswer(e.target.value)}
            className="border focus:ring-2 focus:ring-blue-500 outline-none"
          />
        );
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="bg-white p-4 rounded-2xl shadow-sm hover:shadow-md transition"
    >
      <label className="block font-semibold mb-2">
        {label}
        {isRequired && <span className="text-red-500 ml-1">*</span>}
      </label>
      {description && <p className="text-sm text-gray-500 mb-2">{description}</p>}
      {renderInput()}
    </motion.div>
  );
}
