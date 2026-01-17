// @ts-nocheck
'use client';

import { motion, AnimatePresence, Variants, Easing } from 'framer-motion';
import { X } from 'lucide-react';
import { ExtendedQuestion, Choice } from '../types';

interface RenderSummaryPreviewProps {
  sections: Section[];
  currentLanguage: string;
  onClose: () => void;
}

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
export default function RenderSummaryPreview({
  sections,
  currentLanguage = 'fr',
  onClose,
}: RenderSummaryPreviewProps) {
  const renderQuestionPreview = (q: ExtendedQuestion) => {
    const baseStyle: React.CSSProperties = {
      fontFamily: q.style?.fontFamily || 'Inter, system-ui',
      fontSize: `${q.style?.fontSize || 16}px`,
      color: q.style?.color || '#000000',
      backgroundColor: q.style?.backgroundColor || 'transparent',
      textAlign: q.style?.textAlign || 'left',
      width: q.style?.inputWidth || '100%',
      borderRadius: `${q.style?.borderRadius || 4}px`,
    };

    const label = q.translations?.[currentLanguage]?.label || q.label;
    const placeholder = q.translations?.[currentLanguage]?.placeholder || q.placeholder;
    const description = q.translations?.[currentLanguage]?.description || q.description;
    const errorMessage = q.translations?.[currentLanguage]?.errorMessage || '';

    const inputClass = "w-full p-2 border border-gray-200 rounded-md focus:ring-1 focus:ring-blue-300 disabled:bg-gray-50";

    switch (q.type) {
      case 'text':
      case 'email':
      case 'password':
      case 'color':
      case 'time':
      case 'datetime-local':
      case 'week':
      case 'month':
        return (
          <div style={baseStyle} className="space-y-2">
            <label className="text-sm font-medium text-gray-700">{label}</label>
            {description && <p className="text-xs text-gray-500">{description}</p>}
            <input type={q.type} className={inputClass} placeholder={placeholder || ''} disabled />
            {q.validation?.required && <p className="text-xs text-red-500">{errorMessage || 'Ce champ est requis'}</p>}
          </div>
        );
      case 'textarea':
      case 'codeEditor':
        return (
          <div style={baseStyle} className="space-y-2">
            <label className="text-sm font-medium text-gray-700">{label}</label>
            {description && <p className="text-xs text-gray-500">{description}</p>}
            <textarea className={inputClass} placeholder={placeholder || ''} rows={q.rows || 4} disabled />
            {q.validation?.required && <p className="text-xs text-red-500">{errorMessage || 'Ce champ est requis'}</p>}
          </div>
        );
      case 'number':
      case 'range':
        return (
          <div style={baseStyle} className="space-y-2">
            <label className="text-sm font-medium text-gray-700">{label}</label>
            {description && <p className="text-xs text-gray-500">{description}</p>}
            <input
              type={q.type}
              className={inputClass}
              min={q.numberOptions?.min}
              max={q.numberOptions?.max}
              step={q.numberOptions?.step}
              placeholder={placeholder || ''}
              disabled
            />
            {q.validation?.required && <p className="text-xs text-red-500">{errorMessage || 'Ce champ est requis'}</p>}
          </div>
        );
      case 'date':
        return (
          <div style={baseStyle} className="space-y-2">
            <label className="text-sm font-medium text-gray-700">{label}</label>
            {description && <p className="text-xs text-gray-500">{description}</p>}
            <input type="date" className={inputClass} min={q.dateConstraints?.minDate} max={q.dateConstraints?.maxDate} disabled />
            {q.validation?.required && <p className="text-xs text-red-500">{errorMessage || 'Ce champ est requis'}</p>}
          </div>
        );
      case 'select':
      case 'multiselect':
        return (
          <div style={baseStyle} className="space-y-2">
            <label className="text-sm font-medium text-gray-700">{label}</label>
            {description && <p className="text-xs text-gray-500">{description}</p>}
            <select className={inputClass} multiple={q.type === 'multiselect'} disabled>
              {(q.choices || []).map((c) => (
                <option key={c.id} value={c.value}>{c.translations?.[currentLanguage]?.label || c.label}</option>
              ))}
            </select>
            {q.validation?.required && <p className="text-xs text-red-500">{errorMessage || 'Ce champ est requis'}</p>}
          </div>
        );
      case 'radio':
      case 'checkboxes':
      case 'boolean':
        return (
          <div style={baseStyle} className="space-y-2">
            <label className="text-sm font-medium text-gray-700">{label}</label>
            {description && <p className="text-xs text-gray-500">{description}</p>}
            <div className={q.choiceLayout === 'horizontal' ? 'flex gap-3' : 'space-y-1'}>
              {(q.type === 'boolean' ? [{id: 'bool', value: 'yes', label: label}] : q.choices || []).map((c: Choice) => (
                <label key={c.id} className="flex items-center space-x-2 text-sm text-gray-700">
                  <input type={q.type === 'radio' || q.type === 'boolean' ? 'radio' : 'checkbox'} className="h-4 w-4 text-blue-500 border-gray-200 rounded focus:ring-blue-300 disabled:bg-gray-50" disabled />
                  <span>{c.translations?.[currentLanguage]?.label || c.label}</span>
                </label>
              ))}
              {q.allowOther && (
                <label className="flex items-center space-x-2 text-sm text-gray-700">
                  <input type={q.type === 'radio' || q.type === 'boolean' ? 'radio' : 'checkbox'} className="h-4 w-4 text-blue-500 border-gray-200 rounded focus:ring-blue-300 disabled:bg-gray-50" disabled />
                  <span>Autre</span>
                </label>
              )}
            </div>
            {q.validation?.required && <p className="text-xs text-red-500">{errorMessage || 'Ce champ est requis'}</p>}
          </div>
        );
      case 'file':
      case 'image':
      case 'photoCapture':
      case 'videoCapture':
      case 'audioRecord':
        const accept = q.type === 'image' || q.type === 'photoCapture' ? 'image/*' : q.type === 'videoCapture' ? 'video/*' : q.type === 'audioRecord' ? 'audio/*' : '*';
        return (
          <div style={baseStyle} className="space-y-2">
            <label className="text-sm font-medium text-gray-700">{label}</label>
            {description && <p className="text-xs text-gray-500">{description}</p>}
            <input type="file" className={inputClass} accept={accept} disabled />
            {q.validation?.required && <p className="text-xs text-red-500">{errorMessage || 'Ce champ est requis'}</p>}
          </div>
        );
      case 'signature':
        return (
          <div style={baseStyle} className="space-y-2">
            <label className="text-sm font-medium text-gray-700">{label}</label>
            {description && <p className="text-xs text-gray-500">{description}</p>}
            <div className="w-full h-32 border border-gray-200 rounded-md bg-gray-50 flex items-center justify-center text-gray-400">Zone de signature (preview)</div>
            {q.validation?.required && <p className="text-xs text-red-500">{errorMessage || 'Ce champ est requis'}</p>}
          </div>
        );
      case 'rating':
        return (
          <div style={baseStyle} className="space-y-2">
            <label className="text-sm font-medium text-gray-700">{label}</label>
            {description && <p className="text-xs text-gray-500">{description}</p>}
            <div className="flex space-x-1">
              {[1, 2, 3, 4, 5].map((star) => <span key={star} className="text-yellow-400 text-lg">★</span>)}
            </div>
            {q.validation?.required && <p className="text-xs text-red-500">{errorMessage || 'Ce champ est requis'}</p>}
          </div>
        );
      case 'matrix':
      case 'table':
        return (
          <div style={baseStyle} className="space-y-2">
            <label className="text-sm font-medium text-gray-700">{label}</label>
            {description && <p className="text-xs text-gray-500">{description}</p>}
            <div className="w-full p-2 border border-gray-200 rounded-md bg-gray-50 text-gray-400">Preview matrice/table (configurable)</div>
            {q.validation?.required && <p className="text-xs text-red-500">{errorMessage || 'Ce champ est requis'}</p>}
          </div>
        );
      case 'ranking':
        return (
          <div style={baseStyle} className="space-y-2">
            <label className="text-sm font-medium text-gray-700">{label}</label>
            {description && <p className="text-xs text-gray-500">{description}</p>}
            <div className="w-full p-2 border border-gray-200 rounded-md bg-gray-50 text-gray-400">Preview ranking (drag & drop items)</div>
            {q.validation?.required && <p className="text-xs text-red-500">{errorMessage || 'Ce champ est requis'}</p>}
          </div>
        );
      case 'tagsInput':
        return (
          <div style={baseStyle} className="space-y-2">
            <label className="text-sm font-medium text-gray-700">{label}</label>
            {description && <p className="text-xs text-gray-500">{description}</p>}
            <input type="text" className={inputClass} placeholder={placeholder || 'Enter tags separated by commas'} disabled />
            {q.validation?.required && <p className="text-xs text-red-500">{errorMessage || 'Ce champ est requis'}</p>}
          </div>
        );
      case 'barcode':
        return (
          <div style={baseStyle} className="space-y-2">
            <label className="text-sm font-medium text-gray-700">{label}</label>
            {description && <p className="text-xs text-gray-500">{description}</p>}
            <div className="w-full p-2 border border-gray-200 rounded-md bg-gray-50 text-gray-400">Preview barcode scanner input</div>
            {q.validation?.required && <p className="text-xs text-red-500">{errorMessage || 'Ce champ est requis'}</p>}
          </div>
        );
      case 'location':
        return (
          <div style={baseStyle} className="space-y-2">
            <label className="text-sm font-medium text-gray-700">{label}</label>
            {description && <p className="text-xs text-gray-500">{description}</p>}
            <input type="text" className={inputClass} placeholder={placeholder || 'Enter location or coordinates'} disabled />
            {q.validation?.required && <p className="text-xs text-red-500">{errorMessage || 'Ce champ est requis'}</p>}
          </div>
        );
      case 'calculation':
        return (
          <div style={baseStyle} className="space-y-2">
            <label className="text-sm font-medium text-gray-700">{label}</label>
            {description && <p className="text-xs text-gray-500">{description}</p>}
            <div className="w-full p-2 border border-gray-200 rounded-md bg-gray-50 text-gray-400">Calculated result (preview)</div>
            {q.validation?.required && <p className="text-xs text-red-500">{errorMessage || 'Ce champ est requis'}</p>}
          </div>
        );
      case 'captcha':
        return (
          <div style={baseStyle} className="space-y-2">
            <label className="text-sm font-medium text-gray-700">{label}</label>
            {description && <p className="text-xs text-gray-500">{description}</p>}
            <div className="w-full p-2 border border-gray-200 rounded-md bg-gray-50 text-gray-400">CAPTCHA challenge (preview)</div>
            {q.validation?.required && <p className="text-xs text-red-500">{errorMessage || 'Ce champ est requis'}</p>}
          </div>
        );
      case 'custom':
        return (
          <div style={baseStyle} className="space-y-2">
            <label className="text-sm font-medium text-gray-700">{label}</label>
            {description && <p className="text-xs text-gray-500">{description}</p>}
            <div className="w-full p-2 border border-gray-200 rounded-md bg-gray-50 text-gray-400">Custom component (preview)</div>
            {q.validation?.required && <p className="text-xs text-red-500">{errorMessage || 'Ce champ est requis'}</p>}
          </div>
        );
      default:
        return (
          <div style={baseStyle} className="space-y-2">
            <label className="text-sm font-medium text-gray-700">{label}</label>
            {description && <p className="text-xs text-gray-500">{description}</p>}
            <div className="w-full p-2 border border-gray-200 rounded-md text-gray-400">
              Aperçu non disponible pour {q.type}
            </div>
            {q.validation?.required && <p className="text-xs text-red-500">{errorMessage || 'Ce champ est requis'}</p>}
          </div>
        );
    }
  };

  const renderSectionPreview = (section: Section, level: number = 0) => {
    const sectionTitle = section.translations?.[currentLanguage]?.title || section.title;
    const sectionDescription = section.translations?.[currentLanguage]?.description || section.description;
    const sectionStyleApplied: React.CSSProperties = {
      textAlign: section.style?.textAlign || 'left',
    };

    return (
      <motion.div
        key={section.id}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        transition={{ duration: 0.4, ease: 'easeOut' as Easing }}
        className={`p-4 bg-white mt-12 rounded-md border border-gray-200 ${level > 0 ? 'ml-4' : ''}`}
        style={sectionStyleApplied}
      >
        <h3
          className="text-base font-semibold text-gray-800 mb-2"
          style={{
            fontSize: `${section.style?.titleFontSize || 18}px`,
            color: section.style?.titleColor || '#000000',
          }}
        >
          {sectionTitle}
        </h3>
        {sectionDescription && (
          <p
            className="text-sm text-gray-500 mb-4"
            style={{
              fontSize: `${section.style?.descriptionFontSize || 14}px`,
              color: section.style?.descriptionColor || '#666666',
            }}
          >
            {sectionDescription}
          </p>
        )}
        <div className="space-y-4">
          {section.questions.map((q) => (
            <div key={q.id} className="space-y-2">
              <p className="font-medium text-gray-800">
                Q{q.questionNumber} - {q.translations?.[currentLanguage]?.label || q.label}
              </p>
              {renderQuestionPreview(q)}
            </div>
          ))}
        </div>
        {section.subSections && section.subSections.length > 0 && (
          <div className="mt-4 space-y-4">
            {section.subSections.map((subSection) => renderSectionPreview(subSection, level + 1))}
          </div>
        )}
      </motion.div>
    );
  };

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-start justify-center pt-12 px-4 bg-blue-100 mt-20 bg-opacity-50 overflow-auto"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <div className="absolute inset-0" onClick={onClose} />
      <motion.div
        className="relative bg-white rounded-md shadow-md w-full max-w-4xl max-h-[90vh] overflow-auto p-4"
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.4, ease: 'easeOut' as Easing }}
      >
        <div className="flex justify-between items-center mb-4 sticky top-0 bg-white z-10 py-2">
          <h2 className="text-lg font-bold text-gray-800">Aperçu du questionnaire</h2>
          <motion.button
            onClick={onClose}
            className="p-1 text-gray-600 hover:text-gray-800 rounded-md bg-gray-100 hover:bg-gray-200 transition-colors"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <X className="w-5 h-5" />
          </motion.button>
        </div>
        <div className="space-y-4">
          {sections.length === 0 ? (
            <p className="text-gray-500 text-center">Aucune section à afficher.</p>
          ) : (
            sections.map((section) => renderSectionPreview(section, 0))
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}