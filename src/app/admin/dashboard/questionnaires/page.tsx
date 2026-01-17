'use client';

import React, { useState, useEffect, ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { fetchQuestionnaires, deleteQuestionnaire } from "@/domain/utilities/questionnaireService";
import { motion, AnimatePresence } from 'framer-motion';
import { Loader2, CheckCircle, AlertCircle, Trash2, Edit3, Eye, X } from 'lucide-react';

// --- Types ---
interface Questionnaire {
  _id: string;
  title: string;
  description?: string;
  createdAt?: { seconds: number };
}

// --- Composants internes ---
interface ButtonProps {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: "primary" | "danger" | "secondary" | "view" | "edit";
  disabled?: boolean;
  loading?: boolean;
}

const Button: React.FC<ButtonProps> = ({ children, onClick, variant = "primary", disabled, loading }) => {
  const base = "px-3 py-1.5 rounded-md font-medium transition-colors text-sm flex items-center gap-1";
  const styles: Record<string, string> = {
    primary: "bg-indigo-600 text-white hover:bg-indigo-700",
    danger: "bg-rose-500 text-white hover:bg-rose-600",
    secondary: "bg-gray-200 text-gray-800 hover:bg-gray-300",
    view: "bg-teal-500 text-white hover:bg-teal-600",
    edit: "bg-amber-500 text-white hover:bg-amber-600"
  };
  return (
    <button onClick={onClick} className={`${base} ${styles[variant]}`} disabled={disabled || loading}>
      {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : children}
    </button>
  );
};

interface InputProps {
  value: string;
  onChange: (e: ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
}

const Input: React.FC<InputProps> = ({ value, onChange, placeholder }) => (
  <input
    type="text"
    value={value}
    onChange={onChange}
    placeholder={placeholder}
    className="border border-gray-300 rounded-full px-4 py-2 w-full focus:outline-none focus:ring-2 focus:ring-indigo-500 transition bg-white shadow-sm"
  />
);

const Loader: React.FC = () => (
  <div className="flex justify-center py-12">
    <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
  </div>
);

interface ToastProps {
  message: string;
  type: 'success' | 'error';
  onClose: () => void;
}

const Toast: React.FC<ToastProps> = ({ message, type, onClose }) => (
  <motion.div
    initial={{ opacity: 0, y: -50 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -50 }}
    className={`fixed top-4 right-4 px-4 py-2 rounded-md shadow-md text-white flex items-center gap-2 ${
      type === 'success' ? 'bg-green-500' : 'bg-red-500'
    }`}
  >
    {type === 'success' ? <CheckCircle className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
    {message}
    <button onClick={onClose} className="ml-auto text-white hover:text-gray-200">
      <X className="w-4 h-4" />
    </button>
  </motion.div>
);

interface ConfirmModalProps {
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
  loading: boolean;
}

const ConfirmModal: React.FC<ConfirmModalProps> = ({ title, message, onConfirm, onCancel, loading }) => (
  <motion.div
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    exit={{ opacity: 0 }}
    className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
  >
    <div className="bg-white rounded-xl p-6 shadow-xl max-w-sm w-full">
      <h3 className="text-lg font-semibold mb-2">{title}</h3>
      <p className="text-gray-600 mb-6">{message}</p>
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onCancel}>Annuler</Button>
        <Button variant="danger" onClick={onConfirm} loading={loading}>Confirmer</Button>
      </div>
    </div>
  </motion.div>
);

// --- Composant principal ---
const AdminQuestionnaires: React.FC = () => {
  const router = useRouter();
  const [questionnaires, setQuestionnaires] = useState<Questionnaire[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [search, setSearch] = useState<string>("");
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [confirmModal, setConfirmModal] = useState<{ open: boolean; id: string; loading: boolean }>({ open: false, id: '', loading: false });

  useEffect(() => {
    const loadQuestionnaires = async () => {
      try {
        const data = await fetchQuestionnaires();
        setQuestionnaires(data as any);
      } catch (err) {
        showToast("Impossible de charger les questionnaires.", 'error');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    loadQuestionnaires();
  }, []);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleDelete = (id: string) => {
    setConfirmModal({ open: true, id, loading: false });
  };

  const confirmDelete = async () => {
    const { id } = confirmModal;
    setConfirmModal(prev => ({ ...prev, loading: true }));
    try {
      await deleteQuestionnaire(id);
      setQuestionnaires(prev => prev.filter(q => q._id !== id));
      showToast("Questionnaire supprimé avec succès !", 'success');
    } catch {
      showToast("Erreur lors de la suppression.", 'error');
    } finally {
      setConfirmModal({ open: false, id: '', loading: false });
    }
  };

  const handleView = (id: string) => {
    router.push(`/admin/dashboard/questionnaires/${id}/view`);
  };

  const handleEdit = (id: string) => {
    router.push(`/admin/dashboard/questionnaires/${id}/edit`);
  };

  const filtered = questionnaires.filter(q =>
    q.title.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <h1 className="text-2xl md:text-3xl font-bold text-gray-800">Gestion des Questionnaires</h1>
        <Button variant="primary" onClick={() => router.push("/admin/dashboard/questionnaires/create")}>
          + Créer un questionnaire
        </Button>
      </div>

      <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Rechercher un questionnaire..." />
<br /> <br />
      {loading ? (
        <Loader />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
          {filtered.length === 0 ? (
            <p className="text-gray-500 col-span-full text-center py-8">Aucun questionnaire trouvé</p>
          ) : (
            filtered.map(q => (
              <div key={q._id} className="bg-white rounded-xl shadow-md p-4 md:p-6 flex flex-col justify-between hover:shadow-lg transition duration-200">
                <div>
                  <h2 className="text-lg md:text-xl font-semibold text-gray-800 mb-2 truncate">{q.title}</h2>
                  <p className="text-gray-600 text-sm mb-3 line-clamp-2">{q.description || "Pas de description"}</p>
                  <p className="text-gray-400 text-xs">
                    Créé le: {q.createdAt ? new Date(q.createdAt.seconds * 1000).toLocaleDateString() : "N/A"}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 mt-4">
                  <Button variant="view" onClick={() => handleView(q._id)}><Eye className="w-4 h-4" /> Voir</Button>
                  <Button variant="edit" onClick={() => handleEdit(q._id)}><Edit3 className="w-4 h-4" /> Éditer</Button>
                  <Button variant="danger" onClick={() => handleDelete(q._id)}><Trash2 className="w-4 h-4" /> Supprimer</Button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      <AnimatePresence>
        {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      </AnimatePresence>

      <AnimatePresence>
        {confirmModal.open && (
          <ConfirmModal
            title="Confirmer la suppression"
            message="Voulez-vous vraiment supprimer ce questionnaire ? Cette action est irréversible."
            onConfirm={confirmDelete}
            onCancel={() => setConfirmModal({ open: false, id: '', loading: false })}
            loading={confirmModal.loading}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

export default AdminQuestionnaires;