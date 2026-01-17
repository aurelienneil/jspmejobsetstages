// @ts-nocheck
'use client';

import { useState } from 'react';
import { motion, AnimatePresence, Variants } from 'framer-motion';
import { X, Plus, Trash2, Copy, Save, HelpCircle, Eye, EyeOff, Clipboard } from 'lucide-react';
import { ExtendedQuestion, Choice, TranslationMap } from '../../FormBuilder/types';

function genId(prefix = 'q') {
  return `${prefix}-${crypto.randomUUID?.() ?? Date.now()}`;
}

interface Props {
  question?: ExtendedQuestion | null;
  onSave: (q: ExtendedQuestion) => void;
  onCancel: () => void;
  onDuplicate?: (q: ExtendedQuestion) => void;
  currentLanguage: string;
  questionNumber: number;
}

const inputTypes: ExtendedQuestion['type'][] = [
  'text', 'email', 'textarea', 'number', 'range', 'date', 'time', 'datetime-local', 'week', 'month',
  'select', 'multiselect', 'radio', 'checkboxes', 'boolean', 'file', 'image', 'signature', 'rating',
  'matrix', 'table', 'ranking', 'tagsInput', 'color', 'barcode', 'location', 'photoCapture', 
  'videoCapture', 'audioRecord', 'password', 'codeEditor', 'calculation', 'captcha', 'custom'
];

const tabVariants: Variants = {
  hidden: { opacity: 0, y: 10 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.25 } },
  exit: { opacity: 0, y: -10 }
};

export default function QuestionEditor({ question, onSave, onCancel, onDuplicate, currentLanguage, questionNumber }: Props) {
  const [q, setQ] = useState<ExtendedQuestion>(() => {
    const base = question ?? {
      id: genId('q'),
      questionNumber,
      key: `q${questionNumber}_${Date.now()}`,
      analyticsKey: `q${questionNumber}`,
      version: 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      enabled: true,
      published: false,
      visibility: 'private',
      type: 'text',
      choices: [],
      multiple: false,
      allowOther: false,
      choiceLayout: 'vertical',
      validation: { required: false },
      style: { fontFamily: 'Inter, system-ui', fontSize: 16, fontWeight: 'normal', textAlign: 'left', color: '#000', backgroundColor: '#fff', labelPosition: 'top', inputWidth: '100%', borderRadius: 8, borderWidth: 1, borderColor: '#d1d5db', animation: 'fadeIn 0.3s ease-in' },
      translations: { [currentLanguage]: { label: '', description: '', placeholder: '', errorMessage: '' } },
      logic: {},
      tags: [],
      order: questionNumber
    };

    return {
      ...base,
      translations: base.translations ?? { [currentLanguage]: {} },
      choices: base.choices?.map(c => ({ ...c, translations: c.translations ?? { [currentLanguage]: { label: c.label } } })) ?? []
    };
  });

  const [activeTab, setActiveTab] = useState<'content' | 'options' | 'style' | 'validation' | 'logic'>('content');
  const [newChoice, setNewChoice] = useState({ label: '', value: '', hint: '' });
  const [error, setError] = useState<string | null>(null);

  const t = (field: keyof NonNullable<TranslationMap[string]>) => q.translations?.[currentLanguage]?.[field] ?? '';

  const update = <K extends keyof ExtendedQuestion>(key: K, value: ExtendedQuestion[K]) => {
    setQ(prev => ({ ...prev, [key]: value, updatedAt: new Date().toISOString() }));
  };

  const updateStyle = (key: keyof NonNullable<ExtendedQuestion['style']>, value: any) => update('style', { ...q.style, [key]: value });
  const updateValidation = (key: keyof NonNullable<ExtendedQuestion['validation']>, value: any) => update('validation', { ...q.validation, [key]: value });
  const updateLogic = (key: keyof NonNullable<ExtendedQuestion['logic']>, value: any) => update('logic', { ...q.logic, [key]: value || undefined });
  const updateTranslation = (field: keyof TranslationMap, value: string) => setQ(prev => ({
    ...prev,
    translations: { ...prev.translations, [currentLanguage]: { ...prev.translations[currentLanguage], [field]: value } },
    updatedAt: new Date().toISOString()
  }));

  const addChoice = () => {
    if (!newChoice.label.trim()) return setError('Libellé requis');
    const value = newChoice.value || newChoice.label;
    const choice: Choice = {
      id: genId('c'),
      value,
      label: newChoice.label,
      hint: newChoice.hint || undefined,
      order: q.choices?.length + 1,
      translations: { [currentLanguage]: { label: newChoice.label } }
    };
    update('choices', [...q.choices, choice]);
    setNewChoice({ label: '', value: '', hint: '' });
    setError(null);
  };

  const updateChoice = (id: string, patch: Partial<Choice>) => {
    const choice = q.choices?.find(c => c.id === id);
    if (!choice) return;
    update('choices', q.choices?.map(c => c.id === id ? { ...c, ...patch, translations: { ...c.translations, [currentLanguage]: { label: patch.label ?? c.label } } } : c));
  };

  const removeChoice = (id: string) => update('choices', q.choices?.filter(c => c.id !== id));
  const duplicateChoice = (id: string) => {
    const choice = q.choices?.find(c => c.id === id);
    if (!choice) return;
    const newChoice: Choice = { ...choice, id: genId('c'), value: `${choice.value}_copy`, order: q.choices?.length ? q.choices.length + 1 : 1 };
    update('choices', [...q.choices, newChoice]);
  };

  const handleSave = () => {
    if (!t('label').trim()) return setError('Libellé de la question requis');
    update('version', (q.version ?? 0) + 1);
    onSave({ ...q, updatedAt: new Date().toISOString() });
  };

  const handleDuplicate = () => {
    if (!onDuplicate) return;
    const duplicated: ExtendedQuestion = { ...q, id: genId('q'), questionNumber: questionNumber + 1, key: `q${questionNumber + 1}_${Date.now()}`, analyticsKey: `q${questionNumber + 1}`, version: 1, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), published: false };
    onDuplicate(duplicated);
    onCancel();
  };

  const Tooltip = ({ children, text }: { children: React.ReactNode; text: string }) => (
    <div className="group relative inline-block">
      {children}
      <div className="absolute hidden group-hover:block w-64 p-2 text-xs bg-gray-800 text-white rounded-lg shadow-lg -top-10 left-1/2 -translate-x-1/2 z-20 whitespace-normal">{text}</div>
    </div>
  );

  // ────────── RENDER FIELD PAR TYPE ──────────
  const renderFieldByType = () => {
    switch (q.type) {
      case 'text':
      case 'email':
      case 'number':
      case 'password':
      case 'range':
      case 'date':
      case 'time':
      case 'datetime-local':
      case 'week':
      case 'month':
        return <input type={q.type} className="mt-1 w-full p-3 border rounded-lg" placeholder={t('placeholder')} value={t('label')} onChange={e => updateTranslation('label', e.target.value)} />;
      case 'textarea':
        return <textarea className="mt-1 w-full p-3 border rounded-lg" rows={4} placeholder={t('placeholder')} value={t('label')} onChange={e => updateTranslation('label', e.target.value)} />;
      case 'select':
      case 'multiselect':
      case 'radio':
      case 'checkboxes':
        return (
          <div className="space-y-2">
            {q.choices?.map((c, i) => (
              <div key={c.id} className="flex items-center gap-2">
                <span>{i + 1}.</span>
                <input type="text" value={c.translations[currentLanguage]?.label ?? c.label} onChange={e => updateChoice(c.id, { label: e.target.value })} className="flex-1 p-2 border rounded" />
                <button onClick={() => duplicateChoice(c.id)} className="p-2 text-gray-500 hover:text-blue-600"><Copy className="w-4 h-4" /></button>
                <button onClick={() => removeChoice(c.id)} className="p-2 text-red-500 hover:text-red-700"><Trash2 className="w-4 h-4" /></button>
              </div>
            ))}
          </div>
        );
      case 'boolean':
        return <input type="checkbox" checked={!!q.validation?.required} onChange={e => updateValidation('required', e.target.checked)} />;
      case 'color':
        return <input type="color" className="h-10 w-16 rounded" value={q.style?.color} onChange={e => updateStyle('color', e.target.value)} />;
      // Pour les types plus complexes ou custom, on peut mettre un placeholder
      case 'file':
      case 'image':
      case 'signature':
      case 'rating':
      case 'matrix':
      case 'table':
      case 'ranking':
      case 'tagsInput':
      case 'barcode':
      case 'location':
      case 'photoCapture':
      case 'videoCapture':
      case 'audioRecord':
      case 'codeEditor':
      case 'calculation':
      case 'captcha':
      case 'custom':
        return <div className="p-3 border rounded-lg bg-gray-50 text-gray-500">Type: {q.type} (prévisualisation non disponible)</div>;
      default:
        return null;
    }
  };

  return (
    <motion.div className="fixed inset-0 mt-12 z-50 flex items-start justify-center pt-8 px-4 bg-black/30 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onCancel}>
      <motion.div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] overflow-hidden flex flex-col" initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 20 }} onClick={e => e.stopPropagation()}>
        
        {/* Header */}
        <div className="sticky top-0 bg-white border-b z-10 p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-bold text-gray-900">Q{q.questionNumber} — Éditeur</h2>
            <span className="px-3 py-1 text-xs font-medium bg-blue-100 text-blue-700 rounded-full">{q.type.toUpperCase()}</span>
          </div>
          <div className="flex items-center gap-2">
            {onDuplicate && <button onClick={handleDuplicate} className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"><Clipboard className="w-4 h-4" /> Dupliquer</button>}
            <button onClick={handleSave} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"><Save className="w-4 h-4" /> Enregistrer</button>
            <button onClick={onCancel} className="p-2 text-gray-500 hover:text-gray-700"><X className="w-5 h-5" /></button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {renderFieldByType()}
        </div>
      </motion.div>
    </motion.div>
  );
}
