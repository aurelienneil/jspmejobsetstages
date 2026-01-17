'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Job, JobStatus } from '@/domain/entities/Job';
import { auth } from '@/infrastructure/firebase/config';
import Link from 'next/link';
import { FaArrowLeft, FaBriefcase, FaTrash, FaEnvelope } from 'react-icons/fa';
import { getMockJobs } from '@/domain/mocks/mockjobs';

interface Application {
  id?: string; // Ajouté pour Firestore (optionnel pour mock)
  jobId: string;
  appliedAt: Date;
  status: 'pending' | 'accepted' | 'rejected';
  motivation?: string;
}

export default function CandidateDashboardPage() {
  const router = useRouter();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [openApplicationId, setOpenApplicationId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Mock : Simuler candidatures utilisateur (à remplacer par Firestore)
  const userApplications: Application[] = [
    { id: 'app1', jobId: '1', appliedAt: new Date('2025-09-01'), status: 'pending', motivation: 'Motivé pour le poste de développeur.' },
    { id: 'app2', jobId: '2', appliedAt: new Date('2025-09-02'), status: 'accepted', motivation: 'Passionné par le design.' },
    { id: 'app3', jobId: '3', appliedAt: new Date('2025-09-03'), status: 'rejected', motivation: 'Intérêt pour le marketing.' },
  ];

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        // Vérifier utilisateur connecté
        if (!auth.currentUser) {
          router.push('/auth/login?redirect=/dashboard/candidate');
          return;
        }

        // Charger jobs (mock pour l'instant)
        const allJobs = await getMockJobs();
        const activeJobs = allJobs.filter((j) => j.status === JobStatus.ACTIVE);

        // Filtrer jobs correspondant aux candidatures
        const userJobs = activeJobs.filter((job) =>
          userApplications.some((app) => app.jobId === job.id)
        );
        setJobs(userJobs);
        setApplications(userApplications);
      } catch (err) {
        console.error('[CandidateDashboard] Erreur lors du chargement:', err);
        router.push('/jobs');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [router]);

  // Simuler la suppression d'une candidature (à remplacer par Firestore)
  const withdrawApplication = async (applicationId: string) => {
    try {
      const userId = auth.currentUser?.uid;
      if (!userId || !applicationId) return;

      // À remplacer par suppression réelle dans Firestore
      // await deleteDoc(doc(db, `users/${userId}/applications`, applicationId));

      setApplications((prev) => prev.filter((app) => app.id !== applicationId));
    } catch (err) {
      console.error('[CandidateDashboard] Erreur lors de la suppression:', err);
    }
  };

  // Simuler l'envoi d'un message au recruteur (à implémenter)
  const contactRecruiter = (jobId: string) => {
    // À implémenter : redirection ou ouverture d'un formulaire de messagerie
    console.log(`Contacter le recruteur pour le job ${jobId}`);
  };

  // Toggle pour ouvrir/fermer un accordéon
  const toggleAccordion = (applicationId: string) => {
    setOpenApplicationId(openApplicationId === applicationId ? null : applicationId);
  };

  if (loading) {
    return (
      <section className="min-h-screen bg-white flex items-center justify-center pt-[64px]">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full"
        />
      </section>
    );
  }

  return (
    <section className="min-h-screen bg-white font-sans ">
      <div className="max-w-4xl mx-auto p-1 lg:p-3">
        <h1 className="text-lg font-semibold text-blue-900 mb-6 flex items-center gap-2">
          <FaBriefcase className="w-6 h-6" />
          Mes candidatures
        </h1>

        {applications.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-12"
          >
            <FaBriefcase className="w-16 h-16 text-blue-600 mx-auto mb-4" /> {/* Placeholder pour l'illustration */}
            <p className="text-gray-500 mb-4">Vous n’avez pas encore postulé à une offre.</p>
            <Link
              href="/jobs"
              className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-800 text-sm font-medium"
            >
              <FaArrowLeft className="w-4 h-4" />
              Découvrir les offres
            </Link>
          </motion.div>
        ) : (
          <ul className="space-y-4">
            {applications.map((app) => {
              const job = jobs.find((j) => j.id === app.jobId);
              if (!job) return null;

              return (
                <motion.li
                  key={app.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.3 }}
                  className="bg-white rounded-md shadow-sm border border-gray-200"
                >
                  <button
                    className="w-full text-left p-4"
                    onClick={() => toggleAccordion(app.id!)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {job.title}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          {job.companyId ? `Entreprise ID: ${job.companyId}` : 'Recruteur individuel'}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          Candidature envoyée le : {app.appliedAt.toLocaleDateString('fr-FR')}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          Statut :{' '}
                          <span
                            className={`font-medium ${
                              app.status === 'pending'
                                ? 'text-yellow-600'
                                : app.status === 'accepted'
                                ? 'text-green-600'
                                : 'text-red-600'
                            }`}
                          >
                            {app.status === 'pending'
                              ? 'En attente'
                              : app.status === 'accepted'
                              ? 'Acceptée'
                              : 'Rejetée'}
                          </span>
                        </p>
                      </div>
                    </div>
                  </button>
                  <AnimatePresence>
                    {openApplicationId === app.id && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.3 }}
                        className="p-4 border-t border-gray-200"
                      >
                        {app.motivation && (
                          <p className="text-sm text-gray-700 mb-4">
                            <span className="font-medium">Motivation :</span> {app.motivation}
                          </p>
                        )}
                        <div className="flex gap-4">
                          <Link
                            href={`/jobs/${job.id}`}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm"
                          >
                            Voir l’offre
                          </Link>
                          <button
                            onClick={() => contactRecruiter(job.id)}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 text-sm"
                          >
                            <FaEnvelope className="w-4 h-4" />
                            Contacter
                          </button>
                          {app.status === 'pending' && (
                            <button
                              onClick={() => withdrawApplication(app.id!)}
                              className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 text-sm"
                            >
                              <FaTrash className="w-4 h-4" />
                              Retirer
                            </button>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.li>
              );
            })}
          </ul>
        )}
        <motion.div
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="mt-8 text-center"
        >
          <Link
            href="/jobs"
            className="inline-flex items-center gap-2 px-6 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 text-sm"
          >
            <FaArrowLeft className="w-4 h-4" />
            Retour aux offres
          </Link>
        </motion.div>
      </div>
    </section>
  );
}