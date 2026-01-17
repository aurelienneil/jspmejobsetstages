'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { Section, ExtendedQuestion, Choice } from './types';

interface SummaryViewProps {
  sections: Section[];
  onClose: () => void;
}

export default function SummaryView({ sections, onClose }: SummaryViewProps) {
  const renderQuestion = (q: ExtendedQuestion) => {
    const baseStyle = {
      fontFamily: q.style?.fontFamily || 'Inter, system-ui',
      fontSize: `${q.style?.fontSize || 16}px`,
      color: q.style?.color || '#000000',
      backgroundColor: q.style?.backgroundColor || 'transparent',
      textAlign: q.style?.textAlign || 'left',
      width: q.style?.inputWidth || '100%',
      borderRadius: `${q.style?.borderRadius || 8}px`,
    };

    switch (q.type) {
      case 'text':
      case 'textarea':
      case 'password':
        return (
          <div style={baseStyle} className="space-y-2">
            <label className="text-sm font-medium text-gray-600">
              {q.label} {q.validation?.required && <span className="text-red-600">*</span>}
            </label>
            {q.type === 'textarea' ? (
              <textarea
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder={q.placeholder || ''}
                rows={q.rows || 4}
                disabled
              />
            ) : (
              <input
                type={q.type}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder={q.placeholder || ''}
                disabled
              />
            )}
            {q.description && <p className="text-sm text-gray-500">{q.description}</p>}
          </div>
        );
      case 'number':
      case 'range':
        return (
          <div style={baseStyle} className="space-y-2">
            <label className="text-sm font-medium text-gray-600">
              {q.label} {q.validation?.required && <span className="text-red-600">*</span>}
            </label>
            <input
              type={q.type}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              min={q.numberOptions?.min != null ? q.numberOptions.min : undefined}
              max={q.numberOptions?.max != null ? q.numberOptions.max : undefined}
              step={q.numberOptions?.step != null ? q.numberOptions.step : undefined}
              placeholder={q.placeholder || ''}
              disabled
            />
            {q.description && <p className="text-sm text-gray-500">{q.description}</p>}
          </div>
        );
      case 'date':
      case 'time':
      case 'datetime-local':
      case 'week':
      case 'month':
        return (
          <div style={baseStyle} className="space-y-2">
            <label className="text-sm font-medium text-gray-600">
              {q.label} {q.validation?.required && <span className="text-red-600">*</span>}
            </label>
            <input
              type={q.type}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              min={q.dateConstraints?.minDate || undefined}
              max={q.dateConstraints?.maxDate || undefined}
              disabled
            />
            {q.description && <p className="text-sm text-gray-500">{q.description}</p>}
          </div>
        );
      case 'select':
      case 'multiselect':
      case 'radio':
      case 'checkboxes':
        return (
          <div style={baseStyle} className="space-y-2">
            <label className="text-sm font-medium text-gray-600">
              {q.label} {q.validation?.required && <span className="text-red-600">*</span>}
            </label>
            <div
              className={
                q.choiceLayout === 'horizontal'
                  ? 'flex space-x-4'
                  : q.choiceLayout === 'grid'
                  ? 'grid grid-cols-2 gap-4'
                  : 'space-y-2'
              }
            >
              {(q.choices || []).map((c: Choice) => (
                <label key={c.id} className="flex items-center space-x-2">
                  <input
                    type={q.type === 'select' || q.type === 'multiselect' ? 'checkbox' : q.type}
                    disabled
                  />
                  <span>{c.label}</span>
                </label>
              ))}
              {q.allowOther && (
                <label className="flex items-center space-x-2">
                  <input type={q.type === 'select' || q.type === 'multiselect' ? 'checkbox' : q.type} disabled />
                  <span>Autre</span>
                </label>
              )}
            </div>
            {q.description && <p className="text-sm text-gray-500">{q.description}</p>}
          </div>
        );
      case 'boolean':
        return (
          <div style={baseStyle} className="space-y-2">
            <label className="text-sm font-medium text-gray-600">
              {q.label} {q.validation?.required && <span className="text-red-600">*</span>}
            </label>
            <input type="checkbox" disabled />
            {q.description && <p className="text-sm text-gray-500">{q.description}</p>}
          </div>
        );
      case 'file':
      case 'image':
      case 'photoCapture':
      case 'videoCapture':
        return (
          <div style={baseStyle} className="space-y-2">
            <label className="text-sm font-medium text-gray-600">
              {q.label} {q.validation?.required && <span className="text-red-600">*</span>}
            </label>
            <input type="file" className="w-full p-3 border border-gray-300 rounded-lg" disabled />
            {q.description && <p className="text-sm text-gray-500">{q.description}</p>}
          </div>
        );
      case 'signature':
        return (
          <div style={baseStyle} className="space-y-2">
            <label className="text-sm font-medium text-gray-600">
              {q.label} {q.validation?.required && <span className="text-red-600">*</span>}
            </label>
            <div
              className="w-full h-32 border border-gray-300 rounded-lg flex items-center justify-center"
              style={{ backgroundColor: q.signatureOptions?.penColor || '#000000' }}
            >
              <span className="text-gray-400">Zone de signature (aperçu)</span>
            </div>
            {q.description && <p className="text-sm text-gray-500">{q.description}</p>}
          </div>
        );
      case 'rating':
        return (
          <div style={baseStyle} className="space-y-2">
            <label className="text-sm font-medium text-gray-600">
              {q.label} {q.validation?.required && <span className="text-red-600">*</span>}
            </label>
            <div className="flex space-x-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <span key={star} className="text-yellow-400 text-xl">★</span>
              ))}
            </div>
            {q.description && <p className="text-sm text-gray-500">{q.description}</p>}
          </div>
        );
      case 'color':
        return (
          <div style={baseStyle} className="space-y-2">
            <label className="text-sm font-medium text-gray-600">
              {q.label} {q.validation?.required && <span className="text-red-600">*</span>}
            </label>
            <input type="color" className="w-16 h-10 border border-gray-300 rounded-lg" disabled />
            {q.description && <p className="text-sm text-gray-500">{q.description}</p>}
          </div>
        );
      case 'barcode':
      case 'location':
      case 'audioRecord':
      case 'codeEditor':
      case 'calculation':
      case 'captcha':
      case 'custom':
        return (
          <div style={baseStyle} className="space-y-2">
            <label className="text-sm font-medium text-gray-600">
              {q.label} {q.validation?.required && <span className="text-red-600">*</span>}
            </label>
            <div className="w-full p-3 border border-gray-300 rounded-lg text-gray-400">
              Aperçu non disponible pour {q.type}
            </div>
            {q.description && <p className="text-sm text-gray-500">{q.description}</p>}
          </div>
        );
      default:
        return (
          <div style={baseStyle} className="space-y-2">
            <label className="text-sm font-medium text-gray-600">
              {q.label} {q.validation?.required && <span className="text-red-600">*</span>}
            </label>
            <input
              type="text"
              className="w-full p-3 border border-gray-300 rounded-lg"
              placeholder={q.placeholder || ''}
              disabled
            />
            {q.description && <p className="text-sm text-gray-500">{q.description}</p>}
          </div>
        );
    }
  };

  const renderSection = (section: Section, level: number = 0) => {
    return (
      <motion.div
        key={section.id}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className={`border border-gray-200 rounded-xl p-6 bg-white shadow-sm ${level > 0 ? 'ml-6' : ''}`}
      >
        <div className="space-y-4">
          <h3 className="text-xl font-semibold text-gray-800">{section.title}</h3>
          {section.description && (
            <p className="text-sm text-gray-500">{section.description}</p>
          )}
          {section.questions.map((q) => (
            <motion.div
              key={q.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
            >
              {renderQuestion(q)}
            </motion.div>
          ))}
          {section.subSections && section.subSections.length > 0 && (
            <div className="space-y-4">
              {section.subSections.map((subSection) => renderSection(subSection, level + 1))}
            </div>
          )}
        </div>
      </motion.div>
    );
  };

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-start justify-center pt-12 px-4 bg-gradient-to-b from-gray-100 to-gray-200 bg-opacity-90"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <div className="absolute inset-0" onClick={onClose} />
      <motion.div
        className="relative bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-auto ring-1 ring-gray-200"
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
      >
        <div className="flex justify-between items-center p-4 border-b bg-white sticky top-0 z-10">
          <h2 className="text-2xl font-bold text-gray-800">Aperçu du questionnaire</h2>
          <motion.button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full"
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
          >
            <X className="w-5 h-5 text-gray-600" />
          </motion.button>
        </div>
        <div className="p-6 space-y-8">
          {sections.length === 0 ? (
            <p className="text-gray-500 text-center py-6">
              Aucune section à afficher.
            </p>
          ) : (
            sections.map((section) => renderSection(section, 0))
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
