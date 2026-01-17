'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { getMockJobs } from '@/domain/mocks/mockjobs';
import { Job, JobType, JobStatus } from '@/domain/entities/Job';
import Link from 'next/link';
import { JOB_TYPES } from '@/domain/constants/filters';
import { useSession } from 'next-auth/react';

export default function JobDetailPage() {
  const router = useRouter();
  const params = useParams();
  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const { data: session } = useSession();
  const isAuthenticated = session?.user;
  useEffect(() => {
    const fetchJob = async () => {
      setLoading(true);
      try {
        const jobs = getMockJobs();
        const jobId = params.id as string;
        const foundJob = (await jobs).find((j) => j.id === jobId && j.status === JobStatus.ACTIVE);
        if (!foundJob) {
          router.push('/jobs'); // Redirige si job non trouvé ou non actif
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
    return null; // Redirection déjà gérée
  }

  return (
    <section className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          {/* En-tête */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-800">{job.title}</h1>
            <p className="text-gray-600 mt-2">
              {job.companyId ? `Entreprise ID: ${job.companyId}` : 'Recruteur individuel'} | Publié le {job.createdAt.toLocaleDateString('fr-FR')}
            </p>
          </div>

          {/* Contenu principal */}
          <div className="flex flex-col md:flex-row gap-6">
            {/* Détails principaux */}
            <div className="md:w-3/4 bg-white shadow-md rounded-md p-6">
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-semibold text-gray-800">Description</h2>
                  <p className="text-gray-600 mt-2">{job.description}</p>
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-gray-800">Responsabilités</h2>
                  <ul className="list-disc pl-5 mt-2 text-gray-600">
                    {job.responsibilities?.map((responsibility, index) => (
                      <li key={index}>{responsibility}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-gray-800">Exigences</h2>
                  <p className="text-gray-600 mt-2">{job.requirements}</p>
                </div>
              </div>
            </div>

            {/* Sidebar */}
            <motion.aside
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="md:w-1/4 bg-white shadow-md rounded-md p-6 md:sticky md:top-24"
            >
              <div className="space-y-4">
                <div>
                  <h3 className="text-lg font-medium text-gray-800">Type de contrat</h3>
                  <p className="text-gray-600">
                    {JOB_TYPES.find((type) => type.value === job.jobType)?.label || job.jobType}
                  </p>
                </div>
                <div>
                  <h3 className="text-lg font-medium text-gray-800">Rémunération</h3>
                  <p className="text-gray-600">
                    {job.salaryType === 'none' ? 'Bénévolat' : `${job.salary?.toLocaleString('fr-FR')} FCFA ${job.salaryType === 'hourly' ? 'par heure' : job.salaryType === 'monthly' ? 'par mois' : 'fixe'}`}
                  </p>
                </div>
                <div>
                  <h3 className="text-lg font-medium text-gray-800">Localisation</h3>
                  <p className="text-gray-600">
                    {job.location?.city}{job.location?.neighborhood ? `, ${job.location.neighborhood}` : ''} {job.location?.remote ? '(Télétravail possible)' : ''}
                  </p>
                </div>
                <div>
                  <h3 className="text-lg font-medium text-gray-800">Durée</h3>
                  <p className="text-gray-600">{job.duration || 'Non spécifiée'}</p>
                </div>
                <div>
                  <h3 className="text-lg font-medium text-gray-800">Date limite de candidature</h3>
                  <p className="text-gray-600">
                    {job.applicationDeadline ? job.applicationDeadline.toLocaleDateString('fr-FR') : 'Non spécifiée'}
                  </p>
                </div>
                <motion.div
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
              <button
              onClick={async () => {
                if (!isAuthenticated) {
                  router.push("/auth/login");
                  return;
                }

                try {
                  await fetch("/api/apply-to-job", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          jobId: job.id,
                          candidateId: (session?.user as any)?.id,
                        }),
                      }).then(async res => {
                        if (!res.ok) throw new Error((await res.json()).error);
                      });

                  alert("Votre candidature a été soumise !");
                  router.push("/candidate/applications");
                } catch (err: any) {
                  alert(err.message || "Impossible de postuler");
                }
              }}
              className="block w-full px-4 py-2 bg-blue-600 text-white text-center rounded-md hover:bg-blue-700"
            >
              Postuler
              </button>
                </motion.div>
              </div>
            </motion.aside>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
