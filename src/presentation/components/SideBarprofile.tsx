'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { db } from '@/infrastructure/firebase/config';
import { collection, getDocs, query, orderBy } from 'firebase/firestore';
import Link from 'next/link';
import Image from 'next/image';
import { FaBriefcase, FaNewspaper, FaQuoteLeft } from 'react-icons/fa';

interface Job {
  id: string;
  title: string;
  company?: string;
  individual?: string;
  location?: any;
  type: string;
  postedAt: string;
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

function formatLocation(location: any) {
  if (!location) return 'Lieu non défini';
  if (typeof location === 'string') return location;

  const parts = [
    location.city,
    location.neighborhood,
    location.country,
    location.remote ? 'Remote' : null,
  ].filter(Boolean);

  return parts.join(', ');
}

export default function SidebarProfile() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [news, setNews] = useState<News[]>([]);
  const [successStories, setSuccessStories] = useState<SuccessStory[]>([]);
  const [loading, setLoading] = useState(true);

  // Index pour alternance
  const [jobIndex, setJobIndex] = useState(0);
  const [newsIndex, setNewsIndex] = useState(0);
  const [storyIndex, setStoryIndex] = useState(0);

  const maxVisibleItems = 3; // nombre d'éléments visibles à la fois

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const jobsQuery = query(collection(db, 'jobs'), orderBy('postedAt', 'desc'));
        const jobsSnapshot = await getDocs(jobsQuery);
        setJobs(jobsSnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })) as Job[]);

        const newsQuery = query(collection(db, 'news'), orderBy('date', 'desc'));
        const newsSnapshot = await getDocs(newsQuery);
        setNews(newsSnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })) as News[]);

        const storiesQuery = query(collection(db, 'successStories'), orderBy('date', 'desc'));
        const storiesSnapshot = await getDocs(storiesQuery);
        setSuccessStories(
          storiesSnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })) as SuccessStory[]
        );
      } catch (err) {
        console.error('[SidebarProfile] Erreur fetch Firestore:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      if (jobs.length > 0) setJobIndex((prev) => (prev + maxVisibleItems) % jobs.length);
      if (news.length > 0) setNewsIndex((prev) => (prev + maxVisibleItems) % news.length);
      if (successStories.length > 0)
        setStoryIndex((prev) => (prev + maxVisibleItems) % successStories.length);
    }, 4000); // ⏳ 20 secondes

    return () => clearInterval(interval);
  }, [jobs.length, news.length, successStories.length]);

  const getVisibleItems = <T,>(items: T[], startIndex: number) => {
    if (items.length <= maxVisibleItems) return items;
    return [...items, ...items].slice(startIndex, startIndex + maxVisibleItems);
  };

  const listVariants = {
    initial: { opacity: 0, y: 15 },
    animate: { opacity: 1, y: 0, transition: { duration: 0.6 } },
    exit: { opacity: 0, y: -15, transition: { duration: 0.4 } },
  };

  return (
    <motion.aside
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.5 }}
      className="w-80 bg-gradient-to-b from-white via-gray-50 to-gray-100 rounded-xl shadow-lg p-6 sticky top-20 border border-gray-200"
    >
      {/* Offres du moment */}
      <div className="mb-6">
        <h3 className="text-md font-semibold text-indigo-600 flex items-center gap-2 mb-4">
          <FaBriefcase /> Offres du moment
        </h3>
        {loading ? (
          <div className="animate-pulse space-y-4">
            <div className="h-4 bg-gray-200 rounded w-3/4"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2"></div>
          </div>
        ) : jobs.length > 0 ? (
          <AnimatePresence mode="wait">
            <motion.ul
              key={jobIndex}
              variants={listVariants}
              initial="initial"
              animate="animate"
              transition={{duration:1.5}}
              exit="exit"
              className="space-y-4"
            >
              {getVisibleItems(jobs, jobIndex).map((job) => (
                <li key={job.id}>
                  <Link
                    href={`/jobs/${job.id}`}
                    className="block hover:bg-indigo-50 p-3 rounded-lg transition-all duration-300 border border-transparent hover:border-indigo-200"
                  >
                    <p className="font-medium text-gray-800">{job.title}</p>
                    <p className="text-sm text-gray-600">
                      {job.individual && job.company
                        ? `${job.individual} / ${job.company}`
                        : job.individual || job.company || 'Auteur inconnu'}
                    </p>
                    <p className="text-xs text-gray-500">
                      {formatLocation(job.location)} • {job.type}
                    </p>
                  </Link>
                </li>
              ))}
            </motion.ul>
          </AnimatePresence>
        ) : (
          <p className="text-gray-600 text-sm">Aucune offre disponible</p>
        )}
      </div>

      {/* Actualités */}
      <div className="mb-6">
        <h3 className="text-md font-semibold text-indigo-600 flex items-center gap-2 mb-4">
          <FaNewspaper /> Actualités
        </h3>
        {loading ? (
          <div className="animate-pulse space-y-4">
            <div className="h-4 bg-gray-200 rounded w-3/4"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2"></div>
          </div>
        ) : news.length > 0 ? (
          <AnimatePresence mode="wait">
            <motion.ul
              key={newsIndex}
              variants={listVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="space-y-4"
            >
              {getVisibleItems(news, newsIndex).map((item) => (
                <li key={item.id} className="flex items-start gap-3">
                  {item.imageUrl && (
                    <div className="w-16 h-16 flex-shrink-0">
                      <Image
                        src={item.imageUrl}
                        alt={item.title}
                        width={64}
                        height={64}
                        className="rounded-md object-cover border border-gray-200"
                      />
                    </div>
                  )}
                  <div>
                    <p className="font-medium text-gray-800">{item.title}</p>
                    <p className="text-sm text-gray-600">{item.description}</p>
                  </div>
                </li>
              ))}
            </motion.ul>
          </AnimatePresence>
        ) : (
          <p className="text-gray-600 text-sm">Aucune actualité disponible</p>
        )}
      </div>

      {/* Success Stories */}
      <div>
        <h3 className="text-md font-semibold text-indigo-600 flex items-center gap-2 mb-4">
          <FaQuoteLeft /> Success Stories
        </h3>
        {loading ? (
          <div className="anzimate-pulse space-y-4">
            <div className="h-4 bg-gray-200 rounded w-3/4"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2"></div>
          </div>
        ) : successStories.length > 0 ? (
          <AnimatePresence mode="wait">
            <motion.ul
              key={storyIndex}
              variants={listVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="space-y-4"
            >
              {getVisibleItems(successStories, storyIndex).map((story) => (
                <li
                  key={story.id}
                  className="p-3 rounded-lg bg-gradient-to-r from-gray-50 to-gray-100 shadow-sm"
                >
                  <p className="text-sm text-gray-600 italic">"{story.quote}"</p>
                  <p className="text-sm font-medium text-gray-800 mt-1">{story.author}</p>
                  <p className="text-xs text-gray-500">{story.role}</p>
                </li>
              ))}
            </motion.ul>
          </AnimatePresence>
        ) : (
          <p className="text-gray-600 text-sm">Aucune histoire disponible</p>
        )}
      </div>
    </motion.aside>
  );
}
