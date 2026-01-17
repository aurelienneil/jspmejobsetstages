'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

interface JobInProgress {
  id: string;
  title: string;
  startDate: string;
}

export default function JobsInProgressTab() {
  const [jobs, setJobs] = useState<JobInProgress[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const res = await fetch('/api/jobs/in-progress');
        const data = await res.json();
        setJobs(data.jobs || []);
      } catch (err) {
        console.error('[JobsInProgressTab] Erreur:', err);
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
    return <p className="text-gray-500">Aucun travail en cours.</p>;
  }

  return (
    <ul className="space-y-4">
      {jobs.map((job) => (
        <li key={job.id} className="bg-white rounded-md shadow-sm border border-gray-200 p-4">
          <p className="text-sm font-medium text-gray-900">{job.title}</p>
          <p className="text-xs text-gray-500 mt-1">
            Début : {new Date(job.startDate).toLocaleDateString('fr-FR')}
          </p>
        </li>
      ))}
    </ul>
  );
}
