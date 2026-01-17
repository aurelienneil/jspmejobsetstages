'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  collection,
  setDoc,
  doc,
  getDocs,
  deleteDoc,
} from 'firebase/firestore';
import {
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject,
} from 'firebase/storage';
import { db, storage } from '@/infrastructure/firebase/config';
import { useAlert } from '@/presentation/components/AlertProvider';
import Image from 'next/image';
import intelligenceData from '@/domain/constants/questions.json';

interface IntelligenceType {
  intelligenceType: string;
}

interface JobSuggestion {
  id: string;
  title: string;
  requiredIntelligence: Record<string, number>;
  imageUrl?: string | null;
  imagePath?: string | null;
}

export default function AdminJobSuggestionsPage() {
  const { showAlert } = useAlert();
  const [activeTab, setActiveTab] = useState<'add' | 'list'>('add');
  const [title, setTitle] = useState('');
  const [requiredScores, setRequiredScores] = useState<Record<string, number>>({});
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [jobs, setJobs] = useState<JobSuggestion[]>([]);
  const [listLoading, setListLoading] = useState(false); // loader pour la liste

  const intelligenceTypes = Array.from(
    new Set((intelligenceData as IntelligenceType[]).map((q) => q.intelligenceType))
  );

  // ===== Fetch jobs =====
  const fetchJobs = async () => {
    setListLoading(true);
    try {
      const snapshot = await getDocs(collection(db, 'suggestion_metiers'));
      setJobs(
        snapshot.docs.map((docSnap) => ({
          id: docSnap.id,
          ...docSnap.data(),
        } as JobSuggestion))
      );
    } catch (err) {
      console.error('Erreur chargement métiers:', err);
      showAlert('Impossible de charger les métiers.', 'error');
    } finally {
      setListLoading(false);
    }
  };

  // Actualisation automatique quand on entre dans l'onglet ou qu'on y reste
  useEffect(() => {
    if (activeTab === 'list') {
      fetchJobs();
      const interval = setInterval(fetchJobs, 10000); // auto-refresh toutes les 10s
      return () => clearInterval(interval);
    }
  }, [activeTab]);

  // ===== Ajouter un métier =====
  const handleUploadAndAddJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return showAlert('Le titre du métier est requis.', 'error');

    setLoading(true);
    try {
      let imageUrl: string | null = null;
      let imagePath: string | null = null;

      if (imageFile) {
        const storageRef = ref(storage, `job_images/${title}-${Date.now()}`);
        await uploadBytes(storageRef, imageFile);
        imageUrl = await getDownloadURL(storageRef);
        imagePath = storageRef.fullPath;
      }

      const jobId = title.toLowerCase().replace(/\s+/g, '-');
      const jobData: JobSuggestion = {
        id: jobId,
        title: title.trim(),
        requiredIntelligence: requiredScores,
        imageUrl,
        imagePath,
      };

      await setDoc(doc(db, 'suggestion_metiers', jobId), jobData);

      setJobs((prev) => [...prev, jobData]);
      setTitle('');
      setRequiredScores({});
      setImageFile(null);
      showAlert('Métier ajouté avec succès !', 'success');
    } catch (err) {
      console.error(err);
      showAlert("Erreur lors de l’ajout du métier.", 'error');
    } finally {
      setLoading(false);
    }
  };

  // ===== Supprimer un métier =====
  const handleDeleteJob = async (job: JobSuggestion) => {
    if (!confirm(`Supprimer le métier "${job.title}" ?`)) return;
    setLoading(true);
    try {
      if (job.imagePath) await deleteObject(ref(storage, job.imagePath));
      await deleteDoc(doc(db, 'suggestion_metiers', job.id));
      setJobs((prev) => prev.filter((j) => j.id !== job.id));
      showAlert('Métier supprimé avec succès.', 'success');
    } catch (err) {
      console.error(err);
      showAlert('Erreur lors de la suppression.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-8 px-4 sm:px-6 lg:px-8">
      <motion.div
        initial={{ opacity: 0, y: 50 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="bg-white/90 backdrop-blur-md rounded-lg shadow-xl p-6 sm:p-8 mx-auto w-full max-w-3xl"
      >
        {/* Tabs */}
        <div className="flex gap-4 mb-6">
          <button
            onClick={() => setActiveTab('add')}
            className={`px-4 py-2 rounded-md ${activeTab === 'add' ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}
          >
            Ajouter un métier
          </button>
          <button
            onClick={() => setActiveTab('list')}
            className={`px-4 py-2 rounded-md ${activeTab === 'list' ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}
          >
            Liste des métiers
          </button>
        </div>

        {activeTab === 'add' && (
          <form onSubmit={handleUploadAndAddJob} className="space-y-4">
            {/* Champ titre */}
            <div>
              <label className="block text-sm font-medium text-gray-700">Titre du métier</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                placeholder="Ex. Développeur Web"
                required
              />
            </div>

            {/* Image */}
            <div>
              <label className="block text-sm font-medium text-gray-700">Image illustrative</label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                className="mt-1 w-full"
              />
              {imageFile && (
                <div className="mt-2">
                  <Image src={URL.createObjectURL(imageFile)} alt="Aperçu" width={200} height={120} className="rounded-md object-cover" />
                </div>
              )}
            </div>

            {/* Scores requis */}
            <div>
              <h3 className="text-lg font-semibold mb-2">Scores requis par type d’intelligence</h3>
              {intelligenceTypes.map((type) => (
                <div key={type} className="flex items-center gap-2 mb-2">
                  <span className="capitalize w-44">{type}</span>
                  <input
                    type="number"
                    min={0}
                    max={10}
                    value={requiredScores[type] || 0}
                    onChange={(e) => {
                      let value = Number(e.target.value);
                      if (value > 10) value = 10;
                      if (value < 0) value = 0;
                      setRequiredScores({ ...requiredScores, [type]: value });
                    }}
                    className="w-full px-2 py-1 border border-gray-300 rounded-md"
                    placeholder="Score minimum"
                  />
                </div>
              ))}
            </div>

            <motion.button
              type="submit"
              disabled={loading}
              whileHover={{ scale: 1.05, boxShadow: '0 4px 12px rgba(0, 0, 0, 0.2)' }}
              whileTap={{ scale: 0.95 }}
              className="w-full bg-blue-600 text-white py-2 rounded-md hover:bg-blue-700 disabled:bg-blue-400"
            >
              {loading ? 'Ajout en cours...' : 'Ajouter le métier'}
            </motion.button>
          </form>
        )}

        {activeTab === 'list' && (
          <div className="space-y-4">
            {listLoading ? (
              <div className="flex justify-center py-10">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
              </div>
            ) : jobs.length === 0 ? (
              <p className="text-gray-600">Aucun métier ajouté pour le moment.</p>
            ) : (
              <ul className="space-y-2">
                {jobs.map((job) => (
                  <li key={job.id} className="p-3 bg-gray-100 rounded-md flex justify-between items-center">
                    <div className="flex items-center gap-4">
                      {job.imageUrl && <Image src={job.imageUrl} alt={job.title} width={60} height={40} className="rounded" />}
                      <span>{job.title}</span>
                    </div>
                    <button
                      onClick={() => handleDeleteJob(job)}
                      className="px-3 py-1 bg-red-600 text-white rounded-md hover:bg-red-700"
                      disabled={loading}
                    >
                      Supprimer
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </motion.div>
    </section>
  );
}
