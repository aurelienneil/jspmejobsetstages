// @ts-nocheck
'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence, Variants } from 'framer-motion';
import { X, Plus, Trash2, Copy, Save, HelpCircle, Eye, EyeOff, Lock, Unlock, Clipboard } from 'lucide-react';
import { ExtendedQuestion, Choice, TranslationMap } from './types';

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
  'text', 'textarea', 'number', 'range', 'date', 'select', 'multiselect',
  'radio', 'checkboxes', 'boolean', 'rating'
];

const tabVariants: Variants = {
  hidden: { opacity: 0, y: 10 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.25 } },
  exit: { opacity: 0, y: -10 }
};

export default function QuestionEditor({
  question,
  onSave,
  onCancel,
  onDuplicate,
  currentLanguage,
  questionNumber
}: Props) {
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
      style: {
        fontFamily: 'Inter, system-ui',
        fontSize: 16,
        fontWeight: 'normal',
        textAlign: 'left',
        color: '#000000',
        backgroundColor: '#ffffff',
        labelPosition: 'top',
        inputWidth: '100%',
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#d1d5db',
        animation: 'fadeIn 0.3s ease-in'
      },
      translations: { [currentLanguage]: { label: '', description: '', placeholder: '', errorMessage: '' } },
      logic: {},
      tags: [],
      order: questionNumber
    };

    return {
      ...base,
      questionNumber,
      translations: base.translations ?? { [currentLanguage]: {} },
      choices: base.choices?.map(c => ({
        ...c,
        translations: c.translations ?? { [currentLanguage]: { label: c.label } }
      })) ?? []
    };
  });

  const [activeTab, setActiveTab] = useState<'content' | 'options' | 'style' | 'validation' | 'logic'>('content');
  const [newChoice, setNewChoice] = useState({ label: '', value: '', hint: '' });
  const [error, setError] = useState<string | null>(null);

  const t = (field: keyof NonNullable<TranslationMap[string]>) =>
    q.translations?.[currentLanguage]?.[field] ?? '';

  const update = <K extends keyof ExtendedQuestion>(key: K, value: ExtendedQuestion[K]) => {
    setQ(prev => ({ ...prev, [key]: value, updatedAt: new Date().toISOString() }));
  };

  const updateStyle = (key: keyof NonNullable<ExtendedQuestion['style']>, value: any) => {
    update('style', { ...q.style, [key]: value });
  };

  const updateValidation = (key: keyof NonNullable<ExtendedQuestion['validation']>, value: any) => {
    update('validation', { ...q.validation, [key]: value });
  };

  const updateLogic = (key: keyof NonNullable<ExtendedQuestion['logic']>, value: any) => {
    update('logic', { ...q.logic, [key]: value || undefined });
  };

  const updateTranslation = (field: keyof TranslationMap, value: string) => {
    setQ(prev => ({
      ...prev,
      translations: {
        ...prev.translations,
        [currentLanguage]: { ...prev.translations[currentLanguage], [field]: value }
      },
      updatedAt: new Date().toISOString()
    }));
  };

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
    update('choices', q.choices?.map(c => c.id === id ? {
      ...c, ...patch,
      translations: { ...c.translations, [currentLanguage]: { label: patch.label ?? c.label } }
    } : c));
  };

  const removeChoice = (id: string) => {
    update('choices', q.choices?.filter(c => c.id !== id));
  };

  const duplicateChoice = (id: string) => {
    const choice = q.choices?.find(c => c.id === id);
    if (!choice) return;
    const newChoice: Choice = {
      ...choice,
      id: genId('c'),
      value: `${choice.value}_copy`,
      order: q.choices?.length? q.choices?.length + 1:1
    };
    update('choices', [...q.choices, newChoice]);
  };

  const handleSave = () => {
    if (!t('label').trim()) return setError('Libellé de la question requis');
    update('version', (q.version ?? 0) + 1);
    onSave({ ...q, updatedAt: new Date().toISOString() });
  };

  const handleDuplicate = () => {
    if (!onDuplicate) return;
    const duplicated: ExtendedQuestion = {
      ...q,
      id: genId('q'),
      questionNumber: questionNumber + 1,
      key: `q${questionNumber + 1}_${Date.now()}`,
      analyticsKey: `q${questionNumber + 1}`,
      version: 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      published: false
    };
    onDuplicate(duplicated);
    onCancel();
  };

  const Tooltip = ({ children, text }: { children: React.ReactNode; text: string }) => (
    <div className="group relative inline-block">
      {children}
      <div className="absolute hidden group-hover:block w-64 p-2 text-xs bg-gray-800 text-white rounded-lg shadow-lg -top-10 left-1/2 -translate-x-1/2 z-20 whitespace-normal">
        {text}
      </div>
    </div>
  );

  return (
    <motion.div
      className="fixed inset-0 mt-12 z-50 flex items-start justify-center pt-8 px-4 bg-black/30 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onCancel}
    >
      <motion.div
        className="relative bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] overflow-hidden flex flex-col"
        initial={{ scale: 0.95, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.95, y: 20 }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 bg-white border-b z-10 p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-bold text-gray-900">Q{q.questionNumber} — Éditeur</h2>
            <span className="px-3 py-1 text-xs font-medium bg-blue-100 text-blue-700 rounded-full">
              {inputTypes.find(t => t === q.type)?.toUpperCase() || 'TEXT'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {onDuplicate && (
              <button
                onClick={handleDuplicate}
                className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
              >
                <Clipboard className="w-4 h-4" /> Dupliquer
              </button>
            )}
            <button onClick={handleSave} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition">
              <Save className="w-4 h-4" /> Enregistrer
            </button>
            <button onClick={onCancel} className="p-2 text-gray-500 hover:text-gray-700">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex overflow-x-auto border-b bg-gray-50">
          {(['content', 'options', 'style', 'validation', 'logic'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-5 py-3 text-sm font-medium capitalize transition ${
                activeTab === tab
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              {tab === 'content' && 'Contenu'}
              {tab === 'options' && 'Choix'}
              {tab === 'style' && 'Style'}
              {tab === 'validation' && 'Validation'}
              {tab === 'logic' && 'Logique'}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          <AnimatePresence mode="wait">
            {/* ── CONTENU ── */}
            {activeTab === 'content' && (
              <motion.section key="content" variants={tabVariants} initial="hidden" animate="visible" exit="exit" className="space-y-5">
                <div>
                  <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                    Libellé <Tooltip text="Texte affiché au-dessus du champ"><HelpCircle className="w-4 h-4 text-gray-400" /></Tooltip>
                  </label>
                  <input
                    className="mt-1 w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
                    value={t('label')}
                    onChange={e => updateTranslation('label', e.target.value)}
                    placeholder="Ex: Quel est votre niveau d'études ?"
                  />
                </div>
                <div>
                  <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                    Description <Tooltip text="Texte d'aide sous le libellé"><HelpCircle className="w-4 h-4 text-gray-400" /></Tooltip>
                  </label>
                  <textarea
                    className="mt-1 w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
                    rows={2}
                    value={t('description')}
                    onChange={e => updateTranslation('description', e.target.value)}
                    placeholder="Optionnel"
                  />
                </div>
                <div>
                  <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                    Placeholder <Tooltip text="Texte gris dans le champ vide"><HelpCircle className="w-4 h-4 text-gray-400" /></Tooltip>
                  </label>
                  <input
                    className="mt-1 w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
                    value={t('placeholder')}
                    onChange={e => updateTranslation('placeholder', e.target.value)}
                  />
                </div>
                <div>
                  <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                    Type de champ
                  </label>
                  <select
                    className="mt-1 w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
                    value={q.type}
                    onChange={e => update('type', e.target.value as any)}
                  >
                    {inputTypes.map(t => (
                      <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>
                    ))}
                  </select>
                </div>
              </motion.section>
            )}

            {/* ── CHOIX ── */}
            {activeTab === 'options' && ['select', 'multiselect', 'radio', 'checkboxes'].includes(q.type) && (
              <motion.section key="options" variants={tabVariants} initial="hidden" animate="visible" exit="exit" className="space-y-4">
                <div className="flex gap-2">
                  <input
                    className="flex-1 p-3 border rounded-lg"
                    placeholder="Libellé"
                    value={newChoice.label}
                    onChange={e => setNewChoice({ ...newChoice, label: e.target.value })}
                  />
                  <input
                    className="w-32 p-3 border rounded-lg"
                    placeholder="Valeur"
                    value={newChoice.value}
                    onChange={e => setNewChoice({ ...newChoice, value: e.target.value })}
                  />
                  <input
                    className="flex-1 p-3 border rounded-lg"
                    placeholder="Indice (optionnel)"
                    value={newChoice.hint}
                    onChange={e => setNewChoice({ ...newChoice, hint: e.target.value })}
                  />
                  <button onClick={addChoice} className="p-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                    <Plus className="w-5 h-5" />
                  </button>
                </div>
                <div className="space-y-2">
                  {q.choices?.map((c, i) => (
                    <motion.div
                      key={c.id}
                      layout
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg"
                    >
                      <span className="text-sm font-medium text-gray-600 w-8">{i + 1}.</span>
                      <input
                        className="flex-1 p-2 border rounded"
                        value={c.translations[currentLanguage]?.label ?? c.label}
                        onChange={e => updateChoice(c.id as string, { label: e.target.value })}
                      />
                      <input
                        className="w-24 p-2 border rounded text-xs"
                        value={c.value}
                        onChange={e => updateChoice(c.id as string, { value: e.target.value })}
                      />
                      <button onClick={() => duplicateChoice(c.id as string)} className="p-2 text-gray-500 hover:text-blue-600">
                        <Copy className="w-4 h-4" />
                      </button>
                      <button onClick={() => removeChoice(c.id as string)} className="p-2 text-red-500 hover:text-red-700">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </motion.div>
                  ))}
                </div>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2">
                    <input type="checkbox" checked={q.multiple} onChange={e => update('multiple', e.target.checked)} />
                    <span className="text-sm">Sélection multiple</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input type="checkbox" checked={q.allowOther} onChange={e => update('allowOther', e.target.checked)} />
                    <span className="text-sm">Autoriser "Autre"</span>
                  </label>
                </div>
              </motion.section>
            )}

            {/* ── STYLE (COMPLET) ── */}
            {activeTab === 'style' && (
              <motion.section key="style" variants={tabVariants} initial="hidden" animate="visible" exit="exit" className="space-y-6">
                {/* 1. Typographie */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                      Police <Tooltip text="Famille typographique"><HelpCircle className="w-4 h-4 text-gray-400" /></Tooltip>
                    </label>
                    <select
                      className="mt-1 w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
                      value={q.style?.fontFamily}
                      onChange={e => updateStyle('fontFamily', e.target.value)}
                    >
                      <option>Inter, system-ui</option>
                      <option>Roboto, sans-serif</option>
                      <option>Poppins, sans-serif</option>
                      <option>Lora, serif</option>
                      <option>Monospace, 'Courier New'</option>
                    </select>
                  </div>
                  <div>
                    <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                      Taille <Tooltip text="Taille du texte (px)"><HelpCircle className="w-4 h-4 text-gray-400" /></Tooltip>
                    </label>
                    <div className="flex items-center gap-2 mt-1">
                      <input
                        type="range"
                        min="12"
                        max="32"
                        step="1"
                        value={q.style?.fontSize}
                        onChange={e => updateStyle('fontSize', +e.target.value)}
                        className="flex-1"
                      />
                      <span className="w-12 text-sm text-gray-600">{q.style?.fontSize}px</span>
                    </div>
                  </div>
                  <div>
                    <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                      Épaisseur <Tooltip text="Gras / Normal / Léger"><HelpCircle className="w-4 h-4 text-gray-400" /></Tooltip>
                    </label>
                    <select
                      className="mt-1 w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
                      value={q.style?.fontWeight ?? 'normal'}
                      onChange={e => updateStyle('fontWeight', e.target.value)}
                    >
                      <option value="300">Léger</option>
                      <option value="normal">Normal</option>
                      <option value="600">Semi-gras</option>
                      <option value="bold">Gras</option>
                    </select>
                  </div>
                </div>

                {/* 2. Couleurs */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                      Texte <Tooltip text="Couleur du libellé et du texte saisi"><HelpCircle className="w-4 h-4 text-gray-400" /></Tooltip>
                    </label>
                    <div className="flex items-center gap-2 mt-1">
                      <input type="color" value={q.style?.color} onChange={e => updateStyle('color', e.target.value)} className="h-10 w-16 rounded cursor-pointer" />
                      <input type="text" value={q.style?.color} onChange={e => updateStyle('color', e.target.value)} className="flex-1 p-2 border rounded text-sm" />
                    </div>
                  </div>
                  <div>
                    <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                      Fond <Tooltip text="Arrière-plan du champ"><HelpCircle className="w-4 h-4 text-gray-400" /></Tooltip>
                    </label>
                    <div className="flex items-center gap-2 mt-1">
                      <input type="color" value={q.style?.backgroundColor} onChange={e => updateStyle('backgroundColor', e.target.value)} className="h-10 w-16 rounded cursor-pointer" />
                      <input type="text" value={q.style?.backgroundColor} onChange={e => updateStyle('backgroundColor', e.target.value)} className="flex-1 p-2 border rounded text-sm" />
                    </div>
                  </div>
                </div>

                {/* 3. Bordures */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                      Bordure <Tooltip text="Épaisseur en px"><HelpCircle className="w-4 h-4 text-gray-400" /></Tooltip>
                    </label>
                    <input type="range" min="0" max="8" step="1" value={q.style?.borderWidth ?? 1} onChange={e => updateStyle('borderWidth', +e.target.value)} className="w-full mt-1" />
                    <span className="block text-xs text-gray-500 text-center">{q.style?.borderWidth}px</span>
                  </div>
                  <div>
                    <label className="flex items-center gap-2 text-sm font-medium text-gray-700">Couleur bordure</label>
                    <input type="color" value={q.style?.borderColor ?? '#d1d5db'} onChange={e => updateStyle('borderColor', e.target.value)} className="mt-1 h-10 w-full rounded cursor-pointer" />
                  </div>
                  <div>
                    <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                      Rayon coins <Tooltip text="Arrondi en px"><HelpCircle className="w-4 h-4 text-gray-400" /></Tooltip>
                    </label>
                    <input type="range" min="0" max="24" step="1" value={q.style?.borderRadius} onChange={e => updateStyle('borderRadius', +e.target.value)} className="w-full mt-1" />
                    <span className="block text-xs text-gray-500 text-center">{q.style?.borderRadius}px</span>
                  </div>
                </div>

                {/* 4. Alignement */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="flex items-center gap-2 text-sm font-medium text-gray-700">Position libellé</label>
                    <select className="mt-1 w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500" value={q.style?.labelPosition} onChange={e => updateStyle('labelPosition', e.target.value as any)}>
                      <option value="top">Au-dessus</option>
                      <option value="left">À gauche</option>
                      <option value="inline">En ligne</option>
                    </select>
                  </div>
                  <div>
                    <label className="flex items-center gap-2 text-sm font-medium text-gray-700">Alignement texte</label>
                    <select className="mt-1 w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500" value={q.style?.textAlign} onChange={e => updateStyle('textAlign', e.target.value as any)}>
                      <option value="left">Gauche</option>
                      <option value="center">Centré</option>
                      <option value="right">Droite</option>
                    </select>
                  </div>
                </div>

                {/* 5. Ombres */}
                <div className="space-y-4">
                  <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                    Ombre <Tooltip text="Élévation du champ"><HelpCircle className="w-4 h-4 text-gray-400" /></Tooltip>
                  </label>
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                    {['none', 'sm', 'md', 'lg', 'xl'].map(level => (
                      <button key={level} onClick={() => updateStyle('shadow', level === 'none' ? undefined : level)} className={`p-3 rounded-lg border-2 transition ${(q.style?.shadow ?? 'none') === level ? 'border-blue-600 bg-blue-50' : 'border-gray-300 hover:border-gray-400'}`}>
                        {level.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 6. Animation */}
                <div>
                  <label className="flex items-center gap-2 text-sm font-medium text-gray-700">Animation d’apparition</label>
                  <select className="mt-1 w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500" value={q.style?.animation ?? 'fadeIn 0.3s ease-in'} onChange={e => updateStyle('animation', e.target.value)}>
                    <option value="fadeIn 0.3s ease-in">Fade In</option>
                    <option value="slideDown 0.4s ease-out">Glisser vers le bas</option>
                    <option value="zoomIn 0.3s ease-out">Zoom In</option>
                    <option value="none">Aucune</option>
                  </select>
                </div>

                {/* 7. Largeur */}
                <div>
                  <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                    Largeur <Tooltip text="100% = pleine largeur"><HelpCircle className="w-4 h-4 text-gray-400" /></Tooltip>
                  </label>
                  <input type="text" className="mt-1 w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500" value={q.style?.inputWidth} onChange={e => updateStyle('inputWidth', e.target.value)} placeholder="ex: 100%, 300px, auto" />
                </div>

                {/* 8. Avancé */}
                <details className="mt-4">
                  <summary className="cursor-pointer text-sm font-medium text-gray-700 flex items-center gap-2">Options avancées (padding / margin)</summary>
                  <div className="mt-3 grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs">Padding (px)</label>
                      <input type="number" min="0" max="48" className="mt-1 w-full p-2 border rounded text-sm" value={q.style?.padding ?? 12} onChange={e => updateStyle('padding', +e.target.value)} />
                    </div>
                    <div>
                      <label className="text-xs">Margin bottom (px)</label>
                      <input type="number" min="0" max="64" className="mt-1 w-full p-2 border rounded text-sm" value={q.style?.marginBottom ?? 24} onChange={e => updateStyle('marginBottom', +e.target.value)} />
                    </div>
                  </div>
                </details>
              </motion.section>
            )}

            {/* ── VALIDATION ── */}
            {activeTab === 'validation' && (
              <motion.section key="validation" variants={tabVariants} initial="hidden" animate="visible" exit="exit" className="space-y-4">
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={q.validation?.required as boolean} onChange={e => updateValidation('required', e.target.checked)} />
                  <span className="text-sm font-medium">Champ obligatoire</span>
                  <Tooltip text="L'utilisateur doit répondre"><HelpCircle className="w-4 h-4 text-gray-400" /></Tooltip>
                </label>
                <div>
                  <label className="text-sm font-medium text-gray-700">Message d'erreur</label>
                  <input className="mt-1 w-full p-3 border rounded-lg" value={t('errorMessage')} onChange={e => updateTranslation('errorMessage', e.target.value)} placeholder="Ce champ est requis" />
                </div>
                {q.type === 'number' && (
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm">Min</label>
                      <input type="number" className="mt-1 w-full p-3 border rounded-lg" onChange={e => updateValidation('min', e.target.value ? +e.target.value : undefined)} />
                    </div>
                    <div>
                      <label className="text-sm">Max</label>
                      <input type="number" className="mt-1 w-full p-3 border rounded-lg" onChange={e => updateValidation('max', e.target.value ? +e.target.value : undefined)} />
                    </div>
                  </div>
                )}
              </motion.section>
            )}

            {/* ── LOGIQUE ── */}
            {activeTab === 'logic' && (
              <motion.section key="logic" variants={tabVariants} initial="hidden" animate="visible" exit="exit" className="space-y-5">
                <div>
                  <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                    Afficher si <Tooltip text="Ex: Q1 === 'Oui'"><HelpCircle className="w-4 h-4 text-gray-400" /></Tooltip>
                  </label>
                  <input className="mt-1 w-full p-3 border rounded-lg" value={q.logic?.showIf ?? ''} onChange={e => updateLogic('showIf', e.target.value)} placeholder="Q1 === 'Oui'" />
                </div>
                <div>
                  <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                    Obligatoire si <Tooltip text="Ex: Q2.length > 0"><HelpCircle className="w-4 h-4 text-gray-400" /></Tooltip>
                  </label>
                  <input className="mt-1 w-full p-3 border rounded-lg" value={q.logic?.requireIf ?? ''} onChange={e => updateLogic('requireIf', e.target.value)} placeholder="Q2 === 'Oui'" />
                </div>
                <div>
                  <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                    Sauter vers <Tooltip text="Ex: Q5 si Q3 === 'Non'"><HelpCircle className="w-4 h-4 text-gray-400" /></Tooltip>
                  </label>
                  <input className="mt-1 w-full p-3 border rounded-lg" value={q.logic?.jumpTo ?? ''} onChange={e => updateLogic('jumpTo', e.target.value)} placeholder="Q5 if Q3 === 'Non'" />
                </div>
              </motion.section>
            )}
          </AnimatePresence>

          {error && (
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mt-4 p-3 bg-red-50 text-red-700 rounded-lg text-sm">
              {error}
            </motion.div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t p-4 bg-gray-50 flex justify-between items-center text-xs text-gray-500">
          <div className="flex gap-4">
            <span>Version {q.version}</span>
            <span>Dernière modif: {new Date(q.updatedAt?q.updatedAt:0).toLocaleTimeString()}</span>
          </div>
          <div className="flex gap-2">
            <button onClick={() => update('enabled', !q.enabled)} className="flex items-center gap-1">
              {q.enabled ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              {q.enabled ? 'Visible' : 'Masquée'}
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}