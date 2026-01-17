'use client';

import { useRouter, useParams } from 'next/navigation';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Job, JobStatus } from '@/domain/entities/Job';
import { getMockJobs } from '@/domain/mocks/mockjobs';

export default function ApplySuccessPage() {
  const router = useRouter();
  const params = useParams();
  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchJob = async () => {
      setLoading(true);
      try {
        const jobs = await getMockJobs();
        const jobId = params.id as string;
        const foundJob = jobs.find((j) => j.id === jobId && j.status === JobStatus.ACTIVE);
        if (!foundJob) {
          router.push('/jobs');
          return;
        }
        setJob(foundJob);
      } catch (err) {
        console.error('Erreur lors du fetch du job:', err);
        router.push('/jobs');
      } finally {
        setLoading(false);
      }
    };

    fetchJob();
  }, [params.id, router]);

  if (loading) {
    return (
      <section className="min-h-screen bg-gray-50 flex items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full"
        />
      </section>
    );
  }

  if (!job) {
    return null;
  }

  return (
    <section className="min-h-screen bg-gray-50 flex items-center justify-center">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3 }}
        className="bg-white rounded-md p-6 max-w-md w-full mx-4 shadow-lg text-center"
      >
        <h2 className="text-2xl font-semibold text-gray-800 mb-4">Candidature envoyée</h2>
        <p className="text-gray-600 mb-6">
          Votre candidature pour <span className="font-medium">{job.title}</span> a été envoyée avec succès !
        </p>
        <div className="flex gap-4 justify-center">
          <motion.div
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <Link
              href="/jobs"
              className="inline-block px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
            >
              Retour aux offres
            </Link>
          </motion.div>
          <motion.div
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <Link
              href="/dashboard/candidate"
              className="inline-block px-6 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
            >
              Voir mes candidatures
            </Link>
          </motion.div>
        </div>
      </motion.div>
    </section>
  );
}