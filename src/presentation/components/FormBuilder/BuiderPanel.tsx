// @ts-nocheck
'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence, Variants, Easing } from 'framer-motion';
import { PlusCircle, Edit3, Trash2, Eye, Save, FileText, X, BarChart2, Loader2, AlertTriangle, CheckCircle } from 'lucide-react';
import QuestionEditor from './QuestionEditor';
import ReportManager from './ReportManager';
import { ExtendedQuestion, Choice, TranslationMap, ValidationConfig, StyleConfig, LogicConfig, ScoringConfig } from './types';
import dynamic from 'next/dynamic';
import FormPage from './form/form';
import RenderSummaryPreview from './components/renderSummaryPreview';
import { saveQuestionnaire } from '@/domain/utilities/saveQuestionnaire';

// Types manquants importés ou définis pour cohérence
interface Variable {
  id: string;
  type: 'standard' | 'calculated' | 'function';
  name: string;
  value: string; // Expression JS
}

interface DataDisplayConfig {
  format: 'table' | 'shortText' | 'longText' | 'graph';
  color?: string;
  fontSize?: number;
  textAlign?: 'left' | 'center' | 'right';
  borderRadius?: number;
  graphType?: 'bar' | 'line' | 'pie' | 'scatter';
  graphDataSources?: string[];
  graphLabels?: string[];
  graphOptions?: {
    showLegend?: boolean;
    axisXLabel?: string;
    axisYLabel?: string;
    gridLines?: boolean;
  };
}

interface DisplayedData {
  id: string;
  name: string;
  reference: string;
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

// Type pour une section avec support des sous-sections et styles pour titres/textes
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

// Type pour la configuration du rapport
export interface ReportConfig {
  id: string;
  title: string;
  subtitle?: string;
  sectionsToInclude: string[];
  questionsToInclude: string[];
  variables: Variable[];
  displayedData: DisplayedData[];
  postActions: PostReportAction[];
  displayOptions: {
    showSummary: boolean;
    showDetails: boolean;
    sendResponses: boolean;
    textFormat?: 'table' | 'shortText' | 'longText';
    defaultColor?: string;
    defaultFontSize?: number;
    defaultTextAlign?: 'left' | 'center' | 'right';
  };
  translations?: { [key: string]: { title: string; subtitle?: string } };
}

interface BuilderPanelProps {
  initialSections?: Section[];
  initialReportConfig?: ReportConfig;
  onFormChange?: (sections: Section[]) => void;
  onReportConfigChange?: (config: ReportConfig) => void;
  onSaveForm?: (formName: string, sections: Section[], reportConfig: ReportConfig) => void;
  onPreviewForm?: () => void;
  defaultLanguage?: string;
}

export default function BuilderPanel({
  initialSections = [],
  initialReportConfig = {
    id: 'report-default',
    title: 'Rapport par défaut',
    subtitle: '',
    sectionsToInclude: [],
    questionsToInclude: [],
    variables: [],
    displayedData: [],
    postActions: [],
    displayOptions: { showSummary: true, showDetails: true, sendResponses: false },
  },
  onFormChange,
  onReportConfigChange,
  onSaveForm,
  onPreviewForm,
  defaultLanguage = 'fr',
}: BuilderPanelProps) {
  const [sections, setSections] = useState<Section[]>(initialSections);
  const [reportConfig, setReportConfig] = useState<ReportConfig>(initialReportConfig);
  const [editingQuestion, setEditingQuestion] = useState<ExtendedQuestion | null>(null);
  const [currentSectionId, setCurrentSectionId] = useState<string | null>(null);
  const [showEditor, setShowEditor] = useState(false);
  const [previewSectionId, setPreviewSectionId] = useState<string | null>(null);
  const [editingSectionId, setEditingSectionId] = useState<string | null>(null);
  const [sectionTitle, setSectionTitle] = useState<string>('');
  const [sectionDescription, setSectionDescription] = useState<string>('');
  const [sectionStyle, setSectionStyle] = useState<Section['style']>({
    titleFontSize: 18,
    titleColor: '#000000',
    descriptionFontSize: 14,
    descriptionColor: '#666666',
    textAlign: 'left',
  });
  const [currentLanguage, setCurrentLanguage] = useState<string>(defaultLanguage);
  const [showSummaryPreview, setShowSummaryPreview] = useState(false);
  const [showReportManager, setShowReportManager] = useState(false);
  const [formName, setFormName] = useState<string>('Questionnaire sans titre');
  const [showSandbox, setShowSandbox] = useState(false);
  const [editingField, setEditingField] = useState<'title' | 'description' | 'style' | null>(null);
  const [isLoading, setIsLoading] = useState(false); // Loader global
  const [confirmDialog, setConfirmDialog] = useState<{ open: boolean; title: string; message: string; onConfirm: () => void }>({
    open: false,
    title: '',
    message: '',
    onConfirm: () => {},
  });

  /** Génère un ID unique basé sur timestamp */
  const genId = (prefix = 's') => {
    try {
      return `${prefix}-${crypto.randomUUID()}`;
    } catch {
      return `${prefix}-${Date.now()}`;
    }
  };

  /** Fonction pour recalculer les questionNumber de manière globale et séquentielle */
  const recalculateQuestionNumbers = (secs: Section[]): Section[] => {
    let number = 1;
    const recurse = (sec: Section): Section => {
      const updatedQuestions = sec.questions.map((q) => ({ ...q, questionNumber: number++ }));
      const updatedSubSections = sec.subSections ? sec.subSections.map(recurse) : undefined;
      return { ...sec, questions: updatedQuestions, subSections: updatedSubSections };
    };
    return secs.map(recurse);
  };

  /** Ouvrir le dialogue de confirmation */
  const openConfirmDialog = (title: string, message: string, onConfirm: () => void) => {
    setConfirmDialog({ open: true, title, message, onConfirm });
  };

  /** Fermer le dialogue de confirmation */
  const closeConfirmDialog = () => {
    setConfirmDialog({ ...confirmDialog, open: false });
  };

  /** ➕ Ajouter une nouvelle section ou sous-section */
  const handleAddSection = async (parentSectionId: string | null = null, level: number = 0) => {
    if (level > 5) {
      openConfirmDialog('Limite atteinte', 'Niveau d\'imbrication maximal (5) atteint.', () => {});
      return;
    }
    setIsLoading(true);
    const newSection: Section = {
      id: genId('section'),
      title: `Nouvelle section ${sections.length + 1}`,
      description: '',
      questions: [],
      subSections: [],
      parentSectionId,
      level,
      translations: { [currentLanguage]: { title: `Nouvelle section ${sections.length + 1}`, description: '' } },
      style: {
        titleFontSize: 18,
        titleColor: '#000000',
        descriptionFontSize: 14,
        descriptionColor: '#666666',
        textAlign: 'left',
      },
    };

    let updated: Section[];
    if (parentSectionId) {
      const updateSections = (sections: Section[]): Section[] => {
        return sections.map((s) => {
          if (s.id === parentSectionId) {
            return { ...s, subSections: [...(s.subSections || []), newSection] };
          }
          if (s.subSections) {
            return { ...s, subSections: updateSections(s.subSections) };
          }
          return s;
        });
      };
      updated = updateSections(sections);
    } else {
      updated = [...sections, newSection];
    }

    updated = recalculateQuestionNumbers(updated);
    setSections(updated);
    onFormChange?.(updated);
    setIsLoading(false);
  };

  /** ❌ Supprimer une section ou sous-section */
  const handleDeleteSection = (id: string, parentSectionId: string | null = null) => {
    openConfirmDialog('Confirmer la suppression', 'Voulez-vous vraiment supprimer cette section et toutes ses sous-sections ?', () => {
      setIsLoading(true);
      let updated: Section[];
      if (parentSectionId) {
        const updateSections = (sections: Section[]): Section[] => {
          return sections.map((s) => {
            if (s.id === parentSectionId) {
              return { ...s, subSections: (s.subSections || []).filter((sub) => sub.id !== id) };
            }
            if (s.subSections) {
              return { ...s, subSections: updateSections(s.subSections) };
            }
            return s;
          });
        };
        updated = updateSections(sections);
      } else {
        updated = sections.filter((s) => s.id !== id);
      }

      updated = recalculateQuestionNumbers(updated);
      setSections(updated);
      onFormChange?.(updated);
      if (previewSectionId === id) setPreviewSectionId(null);
      setIsLoading(false);
    });
  };

  /** ✏️ Commencer édition d'un champ spécifique de section */
  const startEditField = (field: 'title' | 'description' | 'style', id: string) => {
    const section = findSection(sections, id);
    if (section) {
      setEditingSectionId(id);
      setEditingField(field);
      if (field === 'title') {
        setSectionTitle(section.translations?.[currentLanguage]?.title || section.title || '');
      } else if (field === 'description') {
        setSectionDescription(section.translations?.[currentLanguage]?.description || section.description || '');
      } else if (field === 'style') {
        setSectionStyle(section.style || {
          titleFontSize: 18,
          titleColor: '#000000',
          descriptionFontSize: 14,
          descriptionColor: '#666666',
          textAlign: 'left',
        });
      }
    }
  };

  /** 💾 Sauvegarder le champ en édition */
  const handleSaveField = (id: string) => {
    if (editingField === 'title' && !sectionTitle.trim()) {
      openConfirmDialog('Erreur', 'Le titre de la section est requis.', () => {});
      return;
    }
    setIsLoading(true);
    const updateSections = (sections: Section[]): Section[] => {
      return sections.map((s) => {
        if (s.id === id) {
          let updated = { ...s };
          if (editingField === 'title') {
            updated = {
              ...updated,
              title: sectionTitle,
              translations: {
                ...updated.translations,
                [currentLanguage]: { ...updated.translations?.[currentLanguage], title: sectionTitle },
              },
            };
          } else if (editingField === 'description') {
            updated = {
              ...updated,
              description: sectionDescription,
              translations: {
                ...updated.translations,
                [currentLanguage]: { ...updated.translations?.[currentLanguage], description: sectionDescription },
              },
            };
          } else if (editingField === 'style') {
            updated = { ...updated, style: sectionStyle };
          }
          return updated;
        }
        if (s.subSections) {
          return { ...s, subSections: updateSections(s.subSections) };
        }
        return s;
      });
    };
    let updated = updateSections(sections);
    updated = recalculateQuestionNumbers(updated);
    setSections(updated);
    onFormChange?.(updated);
    setEditingField(null);
    setIsLoading(false);
  };

  /** Annuler l'édition du champ */
  const handleCancelEditField = () => {
    setEditingField(null);
  };

  /** ➕ Ajouter une question */
  const handleAddQuestion = (sectionId: string) => {
    setCurrentSectionId(sectionId);
    setEditingQuestion(null);
    const totalQuestions = flattenQuestions(sections).length + 1;
    setShowEditor(true);
  };

  /** Fonction pour flatten les questions en ordre global */
  const flattenQuestions = (secs: Section[]): ExtendedQuestion[] => {
    let questions: ExtendedQuestion[] = [];
    const recurse = (sec: Section) => {
      questions = questions.concat(sec.questions);
      if (sec.subSections) {
        sec.subSections.forEach(recurse);
      }
    };
    secs.forEach(recurse);
    return questions;
  };

  /** ✏️ Modifier une question */
  const handleEditQuestion = (sectionId: string, question: ExtendedQuestion) => {
    setCurrentSectionId(sectionId);
    setEditingQuestion(question);
    setShowEditor(true);
  };

  /** ❌ Supprimer une question */
  const handleDeleteQuestion = (sectionId: string, questionId: string) => {
    openConfirmDialog('Confirmer la suppression', 'Voulez-vous vraiment supprimer cette question ?', () => {
      setIsLoading(true);
      const updateSections = (sections: Section[]): Section[] => {
        return sections.map((s) => {
          if (s.id === sectionId) {
            return { ...s, questions: s.questions.filter((q) => q.id !== questionId) };
          }
          if (s.subSections) {
            return { ...s, subSections: updateSections(s.subSections) };
          }
          return s;
        });
      };
      let updated = updateSections(sections);
      updated = recalculateQuestionNumbers(updated);
      setSections(updated);
      onFormChange?.(updated);
      setIsLoading(false);
    });
  };

  /** 💾 Sauvegarder une question */
  const handleSaveQuestion = (newQuestion: ExtendedQuestion) => {
    setIsLoading(true);
    const updateSections = (sections: Section[]): Section[] => {
      return sections.map((s) => {
        if (s.id === currentSectionId) {
          const exists = s.questions.some((q) => q.id === newQuestion.id);
          let updatedQuestions: ExtendedQuestion[];
          if (exists) {
            updatedQuestions = s.questions.map((q) => (q.id === newQuestion.id ? newQuestion : q));
          } else {
            updatedQuestions = [
              ...s.questions,
              { ...newQuestion, id: genId('q'), sectionId: s.id },
            ];
          }
          return { ...s, questions: updatedQuestions };
        }
        if (s.subSections) {
          return { ...s, subSections: updateSections(s.subSections) };
        }
        return s;
      });
    };
    let updated = updateSections(sections);
    updated = recalculateQuestionNumbers(updated);
    setSections(updated);
    onFormChange?.(updated);
    setShowEditor(false);
    setIsLoading(false);
  };

  /** 💾 Sauvegarder le questionnaire */
  const handleSaveForm = async () => {
    if (!formName.trim()) {
      openConfirmDialog('Erreur', 'Le nom du questionnaire est requis.', () => {});
      return;
    }
    setIsLoading(true);
    try {
      const result = await saveQuestionnaire(formName, sections, reportConfig);
      if (result.success) {
        openConfirmDialog('Succès', `Questionnaire enregistré avec succès ! ID : ${result.id}`, () => {});
      } else {
        openConfirmDialog('Erreur', `Erreur lors de l'enregistrement : ${result.error}`, () => {});
      }
    } catch (err) {
      console.error(err);
      openConfirmDialog('Erreur', 'Erreur inattendue lors de l\'enregistrement.', () => {});
    } finally {
      setIsLoading(false);
    }
  };

  /** 🔍 Trouver une section par ID */
  const findSection = (sections: Section[], id: string): Section | undefined => {
    for (const section of sections) {
      if (section.id === id) return section;
      if (section.subSections) {
        const found = findSection(section.subSections, id);
        if (found) return found;
      }
    }
    return undefined;
  };

  useEffect(() => {
    console.log(reportConfig);
  }, [reportConfig]);

  /** Toggle aperçu d'une section */
  const togglePreview = (sectionId: string) => {
    setPreviewSectionId(previewSectionId === sectionId ? null : sectionId);
  };

  /** Rendu de l'aperçu d'une question, étendu à tous les types */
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
      case 'week':
      case 'month':
      case 'datetime-local':
        return (
          <div style={baseStyle} className="space-y-2">
            <label className="text-sm font-medium text-gray-700">{label}</label>
            {description && <p className="text-xs text-gray-500">{description}</p>}
            <input type={q.type} className={inputClass} placeholder={placeholder || ''} disabled />
            {q.validation?.required && <p className="text-xs text-red-500">{errorMessage || 'Ce champ est requis'}</p>}
          </div>
        );
      case 'textarea':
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
        return (
          <div style={baseStyle} className="space-y-2">
            <label className="text-sm font-medium text-gray-700">{label}</label>
            {description && <p className="text-xs text-gray-500">{description}</p>}
            <input type="file" className={inputClass} accept={q.type === 'image' || q.type === 'photoCapture' ? 'image/*' : q.type === 'videoCapture' ? 'video/*' : q.type === 'audioRecord' ? 'audio/*' : '*'} disabled />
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
      case 'tagsInput':
        return (
          <div style={baseStyle} className="space-y-2">
            <label className="text-sm font-medium text-gray-700">{label}</label>
            {description && <p className="text-xs text-gray-500">{description}</p>}
            <input type="text" className={inputClass} placeholder={placeholder || 'Tags or ranking items'} disabled />
            {q.validation?.required && <p className="text-xs text-red-500">{errorMessage || 'Ce champ est requis'}</p>}
          </div>
        );
      case 'barcode':
        return (
          <div style={baseStyle} className="space-y-2">
            <label className="text-sm font-medium text-gray-700">{label}</label>
            {description && <p className="text-xs text-gray-500">{description}</p>}
            <div className="w-full p-2 border border-gray-200 rounded-md bg-gray-50 text-gray-400">Preview scanner barcode</div>
            {q.validation?.required && <p className="text-xs text-red-500">{errorMessage || 'Ce champ est requis'}</p>}
          </div>
        );
      case 'location':
        return (
          <div style={baseStyle} className="space-y-2">
            <label className="text-sm font-medium text-gray-700">{label}</label>
            {description && <p className="text-xs text-gray-500">{description}</p>}
            <input type="text" className={inputClass} placeholder={placeholder || 'Latitude, Longitude'} disabled />
            {q.validation?.required && <p className="text-xs text-red-500">{errorMessage || 'Ce champ est requis'}</p>}
          </div>
        );
      case 'codeEditor':
        return (
          <div style={baseStyle} className="space-y-2">
            <label className="text-sm font-medium text-gray-700">{label}</label>
            {description && <p className="text-xs text-gray-500">{description}</p>}
            <textarea className={inputClass} placeholder={placeholder || 'Code here'} rows={4} disabled />
            {q.validation?.required && <p className="text-xs text-red-500">{errorMessage || 'Ce champ est requis'}</p>}
          </div>
        );
      case 'calculation':
        return (
          <div style={baseStyle} className="space-y-2">
            <label className="text-sm font-medium text-gray-700">{label}</label>
            {description && <p className="text-xs text-gray-500">{description}</p>}
            <div className="w-full p-2 border border-gray-200 rounded-md bg-gray-50 text-gray-400">Résultat calculé (preview)</div>
            {q.validation?.required && <p className="text-xs text-red-500">{errorMessage || 'Ce champ est requis'}</p>}
          </div>
        );
      case 'captcha':
        return (
          <div style={baseStyle} className="space-y-2">
            <label className="text-sm font-medium text-gray-700">{label}</label>
            {description && <p className="text-xs text-gray-500">{description}</p>}
            <div className="w-full p-2 border border-gray-200 rounded-md bg-gray-50 text-gray-400">CAPTCHA preview</div>
            {q.validation?.required && <p className="text-xs text-red-500">{errorMessage || 'Ce champ est requis'}</p>}
          </div>
        );
      case 'custom':
        return (
          <div style={baseStyle} className="space-y-2">
            <label className="text-sm font-medium text-gray-700">{label}</label>
            {description && <p className="text-xs text-gray-500">{description}</p>}
            <div className="w-full p-2 border border-gray-200 rounded-md bg-gray-50 text-gray-400">Composant custom (preview)</div>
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

  /** Animation pour les sections */
  const sectionVariants: Variants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: 'easeOut' as Easing } },
    exit: { opacity: 0, y: -20, transition: { duration: 0.3 } },
  };

  /** Rendu récursif des sections et sous-sections */
  const renderSection = (section: Section, level: number = 0) => {
    const sectionTitle = section.translations?.[currentLanguage]?.title || section.title;
    const sectionDescription = section.translations?.[currentLanguage]?.description || section.description;

    return (
      <motion.div
        key={section.id}
        variants={sectionVariants}
        initial="hidden"
        animate="visible"
        exit="exit"
        className={`border border-gray-200 rounded-md p-4 bg-white shadow-sm ${level > 0 ? 'ml-4' : ''}`}
      >
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4">
          <div className="flex items-center space-x-2 mb-2 sm:mb-0 w-full sm:w-auto">
            {editingSectionId === section.id && editingField === 'title' ? (
              <div className="flex space-x-2 w-full">
                <input
                  autoFocus
                  className="p-2 border border-gray-200 rounded-md focus:ring-1 focus:ring-blue-300 w-full"
                  defaultValue={sectionTitle}
                  onChange={(e) => setSectionTitle(e.target.value)}
                  placeholder="Titre de la section"
                />
                <motion.button
                  onClick={() => handleSaveField(section.id)}
                  className="p-2 bg-green-500 text-white rounded-md hover:bg-green-600 transition-colors"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <Save className="w-4 h-4" />
                </motion.button>
                <motion.button
                  onClick={handleCancelEditField}
                  className="p-2 bg-gray-300 text-gray-800 rounded-md hover:bg-gray-400 transition-colors"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <X className="w-4 h-4" />
                </motion.button>
              </div>
            ) : editingSectionId === section.id && editingField === 'description' ? (
              <div className="flex space-x-2 w-full">
                <textarea
                  autoFocus
                  className="p-2 border border-gray-200 rounded-md focus:ring-1 focus:ring-blue-300 w-full"
                  defaultValue={sectionDescription}
                  onChange={(e) => setSectionDescription(e.target.value)}
                  placeholder="Description de la section"
                  rows={2}
                />
                <motion.button
                  onClick={() => handleSaveField(section.id)}
                  className="p-2 bg-green-500 text-white rounded-md hover:bg-green-600 transition-colors"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <Save className="w-4 h-4" />
                </motion.button>
                <motion.button
                  onClick={handleCancelEditField}
                  className="p-2 bg-gray-300 text-gray-800 rounded-md hover:bg-gray-400 transition-colors"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <X className="w-4 h-4" />
                </motion.button>
              </div>
            ) : editingSectionId === section.id && editingField === 'style' ? (
              <div className="space-y-2 w-full">
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <label>Taille titre</label>
                    <input
                      type="number"
                      className="p-1 border border-gray-200 rounded-md w-full"
                      value={sectionStyle?.titleFontSize}
                      onChange={(e) => setSectionStyle({ ...sectionStyle, titleFontSize: Number(e.target.value) })}
                      min={12}
                      max={24}
                    />
                  </div>
                  <div>
                    <label>Couleur titre</label>
                    <input
                      type="color"
                      className="p-1 border border-gray-200 rounded-md w-full"
                      value={sectionStyle?.titleColor}
                      onChange={(e) => setSectionStyle({ ...sectionStyle, titleColor: e.target.value })}
                    />
                  </div>
                  <div>
                    <label>Taille desc.</label>
                    <input
                      type="number"
                      className="p-1 border border-gray-200 rounded-md w-full"
                      value={sectionStyle?.descriptionFontSize}
                      onChange={(e) => setSectionStyle({ ...sectionStyle, descriptionFontSize: Number(e.target.value) })}
                      min={10}
                      max={16}
                    />
                  </div>
                  <div>
                    <label>Couleur desc.</label>
                    <input
                      type="color"
                      className="p-1 border border-gray-200 rounded-md w-full"
                      value={sectionStyle?.descriptionColor}
                      onChange={(e) => setSectionStyle({ ...sectionStyle, descriptionColor: e.target.value })}
                    />
                  </div>
                  <div className="col-span-2">
                    <label>Alignement</label>
                    <select
                      className="p-1 border border-gray-200 rounded-md w-full"
                      value={sectionStyle?.textAlign}
                      onChange={(e) => setSectionStyle({ ...sectionStyle, textAlign: e.target.value as 'left' | 'center' | 'right' })}
                    >
                      <option value="left">Gauche</option>
                      <option value="center">Centre</option>
                      <option value="right">Droite</option>
                    </select>
                  </div>
                </div>
                <div className="flex space-x-2">
                  <motion.button
                    onClick={() => handleSaveField(section.id)}
                    className="p-2 bg-green-500 text-white rounded-md hover:bg-green-600 transition-colors"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <Save className="w-4 h-4" />
                  </motion.button>
                  <motion.button
                    onClick={handleCancelEditField}
                    className="p-2 bg-gray-300 text-gray-800 rounded-md hover:bg-gray-400 transition-colors"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <X className="w-4 h-4" />
                  </motion.button>
                </div>
              </div>
            ) : (
              <>
                <h3 className="text-base font-semibold text-gray-800">{sectionTitle}</h3>
                <motion.button
                  onClick={() => startEditField('title', section.id)}
                  className="p-1 bg-blue-100 text-blue-600 rounded-md hover:bg-blue-200 transition-colors"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <Edit3 className="w-4 h-4" />
                </motion.button>
              </>
            )}
          </div>
          <div className="flex space-x-2 mt-2 sm:mt-0">
            <motion.button
              onClick={() => togglePreview(section.id)}
              className="p-1 bg-gray-100 text-gray-600 rounded-md hover:bg-gray-200 hover:text-blue-600 transition-colors"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <Eye className="w-4 h-4" />
            </motion.button>
            <motion.button
              onClick={() => handleDeleteSection(section.id, section.parentSectionId)}
              className="p-1 bg-red-100 text-red-600 rounded-md hover:bg-red-200 hover:text-red-800 transition-colors"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <Trash2 className="w-4 h-4" />
            </motion.button>
          </div>
        </div>

        {editingSectionId === section.id && editingField === 'description' ? null : sectionDescription && <p className="text-sm text-gray-500 mb-4">{sectionDescription}</p>}

        {editingSectionId !== section.id || editingField !== 'description' ? (
          <motion.button
            onClick={() => startEditField('description', section.id)}
            className="text-sm text-blue-600 hover:underline"
            whileHover={{ scale: 1.05 }}
          >
            Éditer description
          </motion.button>
        ) : null}

        {editingSectionId !== section.id || editingField !== 'style' ? (
          <motion.button
            onClick={() => startEditField('style', section.id)}
            className="text-sm text-blue-600 hover:underline ml-4"
            whileHover={{ scale: 1.05 }}
          >
            Éditer styles
          </motion.button>
        ) : null}

        {/* Liste des questions */}
        <div className="space-y-3 mt-4">
          {section.questions.map((q) => (
            <motion.div
              key={q.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.3 }}
              className="bg-gray-50 p-3 rounded-md border border-gray-200"
            >
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-2">
                <div className="mb-2 sm:mb-0">
                  <p className="font-medium text-gray-800 text-sm">
                    Q{q.questionNumber} - {q.translations?.[currentLanguage]?.label || q.label}
                  </p>
                  <p className="text-xs text-gray-500">
                    Type : <strong>{q.type}</strong> {q.validation?.required ? '• Obligatoire' : ''}
                  </p>
                  {(q.translations?.[currentLanguage]?.description || q.description) && (
                    <p className="text-xs text-blue-600 mt-1">
                      {q.translations?.[currentLanguage]?.description || q.description}
                    </p>
                  )}
                </div>
                <div className="flex space-x-2">
                  <motion.button
                    onClick={() => handleEditQuestion(section.id, q)}
                    className="p-1 bg-blue-100 text-blue-600 rounded-md hover:bg-blue-200 hover:text-blue-800 transition-colors"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <Edit3 className="w-4 h-4" />
                  </motion.button>
                  <motion.button
                    onClick={() => handleDeleteQuestion(section.id, q.id)}
                    className="p-1 bg-red-100 text-red-600 rounded-md hover:bg-red-200 hover:text-red-800 transition-colors"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <Trash2 className="w-4 h-4" />
                  </motion.button>
                </div>
              </div>
              <AnimatePresence>
                {previewSectionId === section.id && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.3 }}
                    className="mt-3 p-3 bg-white rounded-md border border-gray-200"
                  >
                    {renderQuestionPreview(q)}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
        </div>

        {/* ➕ Ajouter une question */}
        <motion.button
          onClick={() => handleAddQuestion(section.id)}
          className="mt-3 px-3 py-1 bg-green-500 text-white rounded-md flex items-center hover:bg-green-600 transition-colors w-full sm:w-auto text-sm"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <PlusCircle className="w-4 h-4 mr-1" /> Ajouter une question
        </motion.button>

        {/* ➕ Ajouter une sous-section */}
        {section.level < 5 && (
          <motion.button
            onClick={() => handleAddSection(section.id, section.level + 1)}
            className="mt-2 px-3 py-1 bg-blue-500 text-white rounded-md flex items-center hover:bg-blue-600 transition-colors w-full sm:w-auto text-sm"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <PlusCircle className="w-4 h-4 mr-1" /> Ajouter une sous-section
          </motion.button>
        )}

        {/* Sous-sections */}
        {section.subSections && section.subSections.length > 0 && (
          <div className="mt-4 space-y-3">
            {section.subSections.map((subSection) => renderSection(subSection, level + 1))}
          </div>
        )}
      </motion.div>
    );
  };

  return (
    <div className="bg-gray-50 shadow-md rounded-md pt-12 p-4 h-250 max-w-full mx-auto">
      <div className="fixed top-0 left-0 mt-18 w-full bg-white flex flex-col sm:flex-row justify-between items-start sm:items-center px-4 py-3 z-10 shadow-sm">
        <div className="flex flex-col sm:flex-row items-start sm:items-center space-y-2 sm:space-y-0 sm:space-x-3 w-full sm:w-auto">
          <input
            className="text-lg font-bold text-gray-800 p-2 border border-gray-200 rounded-md focus:ring-1 focus:ring-blue-300 w-full sm:w-64"
            value={formName}
            onChange={(e) => setFormName(e.target.value)}
            placeholder="Nom du questionnaire"
          />
          <motion.button
            onClick={handleSaveForm}
            className="px-3 py-1 bg-transparent text-green-600 rounded-md flex items-center hover:text-green-700 transition-colors w-full sm:w-auto text-sm"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <Save className="w-4 h-4 mr-1" /> Enregistrer le questionnaire
          </motion.button>
        </div>
        <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-2 mt-2 sm:mt-0 w-full sm:w-auto">
          <motion.button
            onClick={() => handleAddSection()}
            className="flex items-center px-3 py-1 bg-blue-500 text-white rounded-md hover:bg-blue-600 transition-colors w-full sm:w-auto text-sm"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <PlusCircle className="w-4 h-4 mr-1" /> Nouvelle section
          </motion.button>
          <motion.button
            onClick={() => setShowSummaryPreview(true)}
            className="flex items-center px-3 py-1 bg-purple-500 text-white rounded-md hover:bg-purple-600 transition-colors w-full sm:w-auto text-sm"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <FileText className="w-4 h-4 mr-1" /> Aperçu complet
          </motion.button>
          <motion.button
            onClick={() => setShowReportManager(true)}
            className="flex items-center px-3 py-1 bg-indigo-500 text-white rounded-md hover:bg-indigo-600 transition-colors w-full sm:w-auto text-sm"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <BarChart2 className="w-4 h-4 mr-1" /> Gestionnaire de rapport
          </motion.button>
          <motion.button
            onClick={() => setShowSandbox(true)}
            className="flex items-center px-3 py-1 bg-emerald-500 text-white rounded-md hover:bg-emerald-600 transition-colors w-full sm:w-auto text-sm"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <BarChart2 className="w-4 h-4 mr-1" /> Tester dans la sandbox
          </motion.button>
        </div>
      </div>

      <div className="pt-20">
        {sections.length === 0 && (
          <motion.p
            className="text-gray-500 text-center py-8"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
          >
            Aucune section pour le moment. Cliquez sur “Nouvelle section” pour commencer.
          </motion.p>
        )}
      </div>

      {/* Liste des sections */}
      <div className="space-y-4 mt-3 overflow-scroll h-200 ">{sections.map((section) => renderSection(section, 0))}</div>

      {/* Éditeur de question */}
      <AnimatePresence>
        {showEditor && (
          <QuestionEditor
            question={editingQuestion}
            onSave={handleSaveQuestion}
            onCancel={() => setShowEditor(false)}
            currentLanguage={currentLanguage}
            questionNumber={
              editingQuestion
                ? editingQuestion.questionNumber
                : flattenQuestions(sections).length + 1 // Numéro temporaire pour nouvelle question
            }
          />
        )}
      </AnimatePresence>

      {/* Gestionnaire de rapport */}
      <AnimatePresence>
        {showReportManager && (
          <ReportManager
            sections={sections}
            reportConfig={reportConfig}
            onSave={(updatedConfig) => {
              setReportConfig(updatedConfig);
              onReportConfigChange?.(updatedConfig);
              setShowReportManager(false);
            }}
            onCancel={() => setShowReportManager(false)}
            currentLanguage={currentLanguage}
          />
        )}
      </AnimatePresence>

      {/* Aperçu complet du questionnaire */}
      <AnimatePresence>
        {showSummaryPreview && (
          <RenderSummaryPreview
            sections={sections}
            currentLanguage={currentLanguage}
            onClose={() => setShowSummaryPreview(false)}
          />
        )}
      </AnimatePresence>

      {/* 🧪 Test interactif du questionnaire (FormPage) */}
      <AnimatePresence>
        {showSandbox && (
          <motion.div
            className="fixed inset-0 bg-gray-900 bg-opacity-50 flex items-center justify-center z-50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="relative bg-white w-full max-h-[95vh] overflow-y-auto rounded-md shadow-md">
              <button
                onClick={() => setShowSandbox(false)}
                className="absolute top-2 right-2 bg-gray-100 p-1 rounded-md hover:bg-gray-200"
              >
                <X className="w-5 h-5 text-gray-600" />
              </button>

              {/* On intègre ici la page de remplissage */}
              <div className="p-4">
                <FormPage sections={sections} reportConfig={reportConfig} />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Loader global */}
      <AnimatePresence>
        {isLoading && (
          <motion.div
            className="fixed inset-0 bg-black bg-opacity-30 flex items-center justify-center z-50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="bg-white p-6 rounded-lg shadow-lg flex flex-col items-center">
              <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
              <p className="mt-2 text-sm text-gray-700">Chargement...</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Dialogue de confirmation */}
      <AnimatePresence>
        {confirmDialog.open && (
          <motion.div
            className="fixed inset-0 bg-black bg-opacity-30 flex items-center justify-center z-50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="bg-white p-6 rounded-lg shadow-lg max-w-sm w-full">
              <div className="flex items-center gap-2 mb-4">
                <AlertTriangle className="w-6 h-6 text-yellow-500" />
                <h3 className="text-lg font-semibold text-gray-800">{confirmDialog.title}</h3>
              </div>
              <p className="text-sm text-gray-600 mb-6">{confirmDialog.message}</p>
              <div className="flex justify-end space-x-2">
                <button
                  onClick={closeConfirmDialog}
                  className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300 transition-colors"
                >
                  Annuler
                </button>
                <button
                  onClick={() => {
                    confirmDialog.onConfirm();
                    closeConfirmDialog();
                  }}
                  className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
                >
                  Confirmer
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}