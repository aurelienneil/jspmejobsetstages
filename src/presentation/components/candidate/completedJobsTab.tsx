'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

interface CompletedJob {
  id: string;
  title: string;
  endDate: string;
  rate?: number | null;
}

export default function CompletedJobsTab() {
  const [jobs, setJobs] = useState<CompletedJob[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const res = await fetch('/api/jobs/completed');
        const data = await res.json();
        setJobs(data.jobs || []);
      } catch (err) {
        console.error('[CompletedJobsTab] Erreur:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  if (jobs.length === 0) {
    return <p className="text-gray-500">Aucun travail terminé.</p>;
  }

  return (
    <ul className="space-y-4">
      {jobs.map((job) => (
        <li key={job.id} className="bg-white rounded-md shadow-sm border border-gray-200 p-4">
          <p className="text-sm font-medium text-gray-900">{job.title}</p>
          <p className="text-xs text-gray-500 mt-1">
            Terminé le : {new Date(job.endDate).toLocaleDateString('fr-FR')}
          </p>
          <p className="text-xs text-gray-500 mt-1">
            Note : {job.rate ? `${job.rate}/5` : 'Non noté'}
          </p>
        </li>
      ))}
    </ul>
  );
}
