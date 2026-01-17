'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { Job, JobStatus } from '@/domain/entities/Job';
import { auth } from '@/infrastructure/firebase/config';
import Link from 'next/link';
import { getMockJobs } from '@/domain/mocks/mockjobs';

export default function ApplyPage() {
  const router = useRouter();
  const params = useParams();
  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const [motivation, setMotivation] = useState('');
  const [error, setError] = useState('');

  // Mock : Simuler état candidature (à remplacer par Firestore)
  const hasApplied = false; // Simuler non postulé pour tests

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

        // Vérifier si candidature existe
        if (hasApplied) {
          router.push(`/apply/${jobId}/already-applied`);
        }
      } catch (err) {
        console.error('Erreur lors du fetch du job:', err);
        router.push('/jobs');
      } finally {
        setLoading(false);
      }
    };

    fetchJob();
  }, [params.id, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!motivation.trim()) {
      setError('Veuillez entrer une lettre de motivation.');
      return;
    }

    // Simuler soumission candidature (Firestore dans le futur)
    console.log(`[Apply] Candidature soumise pour job ${params.id}:`, motivation);
    router.push(`/apply/${params.id}/success`);
  };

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
    <section className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="max-w-2xl mx-auto bg-white rounded-md shadow-lg p-6"
        >
          <h2 className="text-2xl font-semibold text-gray-800 mb-4">
            Postuler à {job.title}
          </h2>
          <p className="text-gray-600 mb-6">
            Personnalisez votre candidature pour l’offre de {job.companyId ? `l’entreprise ID: ${job.companyId}` : 'recruteur individuel'}.
          </p>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="motivation" className="block text-sm font-medium text-gray-700">
                Lettre de motivation
              </label>
              <textarea
                id="motivation"
                value={motivation}
                onChange={(e) => setMotivation(e.target.value)}
                rows={6}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                placeholder="Expliquez pourquoi vous êtes le candidat idéal..."
              />
              {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
            </div>
            <div className="flex gap-4">
              <motion.button
                type="submit"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                Soumettre la candidature
              </motion.button>
              <Link
                href="/jobs"
                className="flex-1 px-4 py-2 bg-gray-500 text-white text-center rounded-md hover:bg-gray-600"
              >
                Annuler
              </Link>
            </div>
          </form>
        </motion.div>
      </div>
    </section>
  );
}