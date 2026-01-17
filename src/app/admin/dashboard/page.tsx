'use client';

import { useEffect, useState } from 'react';
import { db, storage } from '@/infrastructure/firebase/config';
import {
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  doc,
  updateDoc,
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import {
  FaPlus,
  FaTrash,
  FaBriefcase,
  FaNewspaper,
  FaQuoteLeft,
  FaStar,
} from 'react-icons/fa';

interface Job {
  id: string;
  title: string;
  company?: string;
  individual?: string; // ajout particulier
  location: string;
  type: string;
  postedAt: string;
  featured?: boolean;
}

interface News {
  id: string;
  title: string;
  date: string;
  description: string;
  imageUrl?: string;
}

interface SuccessStory {
  id: string;
  quote: string;
  author: string;
  role: string;
  imageUrl?: string;
}

export default function AdminDashboard() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [news, setNews] = useState<News[]>([]);
  const [stories, setStories] = useState<SuccessStory[]>([]);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState<any>({});
  const [file, setFile] = useState<File | null>(null);
  const [tab, setTab] = useState<'jobs' | 'news' | 'stories'>('jobs');

  const fetchData = async () => {
    setLoading(true);
    try {
      const jobsSnap = await getDocs(collection(db, 'jobs'));
      setJobs(jobsSnap.docs.map((d) => ({ id: d.id, ...d.data() })) as Job[]);

      const newsSnap = await getDocs(collection(db, 'news'));
      setNews(newsSnap.docs.map((d) => ({ id: d.id, ...d.data() })) as News[]);

      const storiesSnap = await getDocs(collection(db, 'successStories'));
      setStories(
        storiesSnap.docs.map((d) => ({ id: d.id, ...d.data() })) as SuccessStory[]
      );
    } catch (err) {
      console.error('[AdminDashboard] Erreur fetch:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleAdd = async () => {
    try {
      let imageUrl: string | undefined = undefined;

      if (file) {
        const storageRef = ref(storage, `${tab}/${Date.now()}_${file.name}`);
        await uploadBytes(storageRef, file);
        imageUrl = await getDownloadURL(storageRef);
      }

      const col = tab === 'news' ? 'news' : 'successStories';
      await addDoc(collection(db, col), {
        ...form,
        imageUrl,
        date: new Date().toISOString().split('T')[0],
      });

      setForm({});
      setFile(null);
      fetchData();
    } catch (err) {
      console.error('[AdminDashboard] Erreur add:', err);
    }
  };

  const handleDelete = async (col: string, id: string) => {
    try {
      await deleteDoc(doc(db, col, id));
      fetchData();
    } catch (err) {
      console.error('[AdminDashboard] Erreur delete:', err);
    }
  };

  const handleFeature = async (id: string, featured: boolean) => {
    try {
      await updateDoc(doc(db, 'jobs', id), { featured: !featured });
      fetchData();
    } catch (err) {
      console.error('[AdminDashboard] Erreur feature:', err);
    }
  };

  const tabs = [
    { key: 'jobs', label: 'Offres', icon: <FaBriefcase /> },
    { key: 'news', label: 'Actualités', icon: <FaNewspaper /> },
    { key: 'stories', label: 'Success Stories', icon: <FaQuoteLeft /> },
  ] as const;

  return (
    <div className="p-8 max-w-6xl mx-auto">

      {/* Onglets */}
      <div className="flex border-b mb-8">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`flex items-center gap-2 px-6 py-3 font-medium text-sm border-b-2 transition-colors ${
              tab === t.key
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {/* Contenu dynamique */}
      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.25 }}
          className="bg-white shadow-md rounded-lg p-6"
        >
          {/* Formulaire (pas pour jobs) */}
          {tab !== 'jobs' && (
            <div className="mb-6">
              <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <FaPlus /> Ajouter {tab === 'news' ? 'une actualité' : 'une success story'}
              </h2>
              <div className="grid grid-cols-2 gap-4">
                {tab === 'news' && (
                  <>
                    <input
                      placeholder="Titre"
                      className="border p-2 rounded col-span-2"
                      value={form.title || ''}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                    />
                    <input
                      placeholder="Description"
                      className="border p-2 rounded col-span-2"
                      value={form.description || ''}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                    />
                  </>
                )}

                {tab === 'stories' && (
                  <>
                    <input
                      placeholder="Citation"
                      className="border p-2 rounded col-span-2"
                      value={form.quote || ''}
                      onChange={(e) => setForm({ ...form, quote: e.target.value })}
                    />
                    <input
                      placeholder="Auteur"
                      className="border p-2 rounded"
                      value={form.author || ''}
                      onChange={(e) => setForm({ ...form, author: e.target.value })}
                    />
                    <input
                      placeholder="Rôle"
                      className="border p-2 rounded"
                      value={form.role || ''}
                      onChange={(e) => setForm({ ...form, role: e.target.value })}
                    />
                  </>
                )}

                {/* Upload image */}
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  className="col-span-2"
                />
              </div>

              <button
                onClick={handleAdd}
                className="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                Ajouter
              </button>
            </div>
          )}

          {/* Liste */}
          <ul className="divide-y divide-gray-200">
            {(tab === 'jobs' ? jobs : tab === 'news' ? news : stories).map(
              (item: any) => (
                <li
                  key={item.id}
                  className="flex justify-between items-start py-3"
                >
                  <div className="flex flex-col">
                    {/* JOBS */}
                    {tab === 'jobs' ? (
                      <>
                        <div className="flex items-center gap-2">
                          <span className="text-gray-900 font-semibold">{item.title}</span>
                          {item.featured && <FaStar className="text-yellow-500" />}
                        </div>
                        <span className="text-sm text-gray-600">
                          {item.individual && item.company
                            ? `${item.individual} / ${item.company}`
                            : item.individual || item.company || 'Auteur inconnu'}
                        </span>
                        <span className="text-xs text-gray-500">
                          {item.location.city} • {item.type}
                        </span>
                        <Link
                          href={`/jobs/${item.id}`}
                          className="text-blue-600 text-sm mt-1 hover:underline"
                        >
                          Voir l’offre
                        </Link>
                      </>
                    ) : (
                      // NEWS & STORIES
                      <div className="flex items-center gap-3">
                        {item.imageUrl && (
                          <img
                            src={item.imageUrl}
                            alt=""
                            className="w-10 h-10 object-cover rounded"
                          />
                        )}
                        <span className="text-gray-800 font-medium">
                          {item.title || item.quote || 'Sans titre'}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex gap-3 ml-4">
                    {tab === 'jobs' && (
                      <button
                        onClick={() => handleFeature(item.id, item.featured ?? false)}
                        className={`px-3 py-1 rounded text-sm ${
                          item.featured
                            ? 'bg-yellow-500 text-white'
                            : 'bg-gray-200 text-gray-700'
                        }`}
                      >
                        {item.featured ? 'En avant' : 'Mettre en avant'}
                      </button>
                    )}
                    <button
                      onClick={() => handleDelete(tab, item.id)}
                      className="text-red-600 hover:text-red-800"
                    >
                      <FaTrash />
                    </button>
                  </div>
                </li>
              )
            )}
          </ul>

          {(tab === 'jobs' ? jobs : tab === 'news' ? news : stories).length === 0 && (
            <p className="text-gray-500 text-sm mt-4">Aucun élément pour l’instant</p>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
