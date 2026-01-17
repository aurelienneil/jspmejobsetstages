'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { Job, JobStatus } from '@/domain/entities/Job';
import { collection, query, where, getDocs, updateDoc, deleteDoc, doc } from 'firebase/firestore';
import { FaPlus, FaEdit, FaTrash, FaSpinner, FaExclamationCircle, FaEye } from 'react-icons/fa';
import { db } from '@/infrastructure/firebase/config';

export default function RecruiterDashboardPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const userId = (session?.user as any)?.id;
  const userRole = (session?.user as any)?.role;
  const [jobs, setJobs] = useState<Job[]>([]);
  const [filteredJobs, setFilteredJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<JobStatus | 'all'>('all');
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Fetch jobs from Firestore
  const fetchJobs = async () => {
    if (!userId) {
      setError('Utilisateur non authentifié.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const q = query(collection(db, 'jobs'), where('recruiterId', '==', userId));
      const querySnapshot = await getDocs(q);
      const jobsData: Job[] = querySnapshot.docs.map((doc) => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data,
          createdAt: data.createdAt?.toDate() ?? new Date(),
          updatedAt: data.updatedAt?.toDate() ?? new Date(),
          postedAt: data.postedAt?.toDate() ?? new Date(),
          applicationDeadline: data.applicationDeadline?.toDate() ?? null,
        } as Job;
      });
      setJobs(jobsData);
      setFilteredJobs(jobsData);
    } catch (err: any) {
      setError('Erreur lors du chargement des annonces.');
      console.error('Fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  // Filter jobs based on status
  useEffect(() => {
    if (statusFilter === 'all') {
      setFilteredJobs(jobs);
    } else {
      setFilteredJobs(jobs.filter((job) => job.status === statusFilter));
    }
  }, [statusFilter, jobs]);

  // Load jobs and check authorization
  useEffect(() => {
    if (status === 'loading') return;
    if (!session || userRole !== 'recruiter') {
      router.push('/auth/login?redirect=/recruiter/dashboard');
      return;
    }
    fetchJobs();
  }, [session, status, router, userId, userRole]);

  // Handle status toggle
  const toggleJobStatus = async (jobId: string, currentStatus: JobStatus) => {
    if (!jobId) {
      setError('Identifiant de l’annonce invalide.');
      return;
    }
    setActionLoading(jobId);
    try {
      const newStatus = currentStatus === JobStatus.ACTIVE ? JobStatus.INACTIVE : JobStatus.ACTIVE;
      const jobRef = doc(db, 'jobs', jobId);
      await updateDoc(jobRef, { status: newStatus, updatedAt: new Date() });
      setJobs((prev) =>
        prev.map((job) =>
          job.id === jobId ? { ...job, status: newStatus, updatedAt: new Date() } : job
        )
      );
    } catch (err: any) {
      setError('Erreur lors de la mise à jour du statut.');
      console.error('Toggle status error:', err);
    } finally {
      setActionLoading(null);
    }
  };

  // Handle job deletion
  const deleteJob = async (jobId: string) => {
    if (!jobId) {
      setError('Identifiant de l’annonce invalide.');
      return;
    }
    if (!confirm('Voulez-vous vraiment supprimer cette annonce ?')) return;
    setActionLoading(jobId);
    try {
      const jobRef = doc(db, 'jobs', jobId);
      await deleteDoc(jobRef);
      setJobs((prev) => prev.filter((job) => job.id !== jobId));
    } catch (err: any) {
      setError('Erreur lors de la suppression de l’annonce.');
      console.error('Delete error:', err);
    } finally {
      setActionLoading(null);
    }
  };

  // Animation variants
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { duration: 0.5, staggerChildren: 0.1 } },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 10 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.3 } },
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <FaSpinner className="animate-spin text-blue-600 text-3xl" />
      </div>
    );
  }

  return (
    <motion.div
      className="mx-auto  p-4 ml-4 bg-white/80 backdrop-blur-md rounded-lg shadow-sm mt-5 border border-gray-200"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      <div className="flex justify-between items-center mb-6">
        <motion.h1 variants={itemVariants} className="text-2xl font-semibold text-gray-900">
          Mes annonces
        </motion.h1>
        <Link
          href="/recruiter/dashboard/create"
          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors text-sm font-medium"
        >
          <FaPlus /> Nouvelle annonce
        </Link>
      </div>

      <AnimatePresence>
        {error && (
          <motion.p
            variants={itemVariants}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="text-red-600 mb-4 flex items-center gap-2"
          >
            <FaExclamationCircle /> {error}
          </motion.p>
        )}
      </AnimatePresence>

      {/* Status Filter */}
      <motion.div variants={itemVariants} className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">Filtrer par statut</label>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as JobStatus | 'all')}
          className="w-full md:w-1/4 border border-gray-300 rounded-md px-4 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
        >
          <option value="all">Tous</option>
          {Object.values(JobStatus).map((status) => (
            <option key={status} value={status}>
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </option>
          ))}
        </select>
      </motion.div>

      {/* Job List */}
      <motion.div
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
        variants={containerVariants}
      >
        {filteredJobs.length === 0 && (
          <motion.p variants={itemVariants} className="text-gray-600 col-span-full">
            Aucune annonce trouvée pour ce statut.
          </motion.p>
        )}
        <AnimatePresence>
          {filteredJobs.map((job) => (
            <motion.div
              key={job.id}
              variants={itemVariants}
              initial="hidden"
              animate="visible"
              exit={{ opacity: 0, scale: 0.95 }}
              className="border border-gray-200 rounded-md p-4 bg-white/90 backdrop-blur-sm shadow hover:shadow-md transition-all"
            >
              <h2 className="font-semibold text-lg text-gray-900">{job.title}</h2>
              <p className="text-gray-600 text-sm">
                {job.location?.city
                  ? `${job.location.city}${job.location.country ? `, ${job.location.country}` : ''}`
                  : job.isRemote
                  ? 'Télétravail'
                  : 'Localisation non précisée'}
              </p>
              <p className="text-sm mt-1 text-gray-600">
                Statut: {job.status.charAt(0).toUpperCase() + job.status.slice(1)}
              </p>
              <p className="text-sm text-gray-600">
                Type: {job.jobType.charAt(0).toUpperCase() + job.jobType.slice(1).replace('_', ' ')}
              </p>
              {job.applicationDeadline && (
                <p className="text-sm text-gray-600">
                  Date limite: {new Date(job.applicationDeadline).toLocaleDateString()}
                </p>
              )}
              <div className="mt-3 flex gap-2 flex-wrap">
                <Link
                  href={`/recruiter/dashboard/details/${job.id}`}
                  className="text-blue-600 hover:underline text-sm font-medium flex items-center gap-1"
                >
                  <FaEye /> Voir détails
                </Link>
                <Link
                  href={`/recruiter/dashboard/edit/${job.id}`}
                  className="text-blue-600 hover:underline text-sm font-medium flex items-center gap-1"
                >
                  <FaEdit /> Modifier
                </Link>
                <button
                  onClick={() => job.id && toggleJobStatus(job.id, job.status)}
                  disabled={actionLoading === job.id || !job.id}
                  className={`text-sm font-medium ${
                    job.status === JobStatus.ACTIVE
                      ? 'text-yellow-600 hover:text-yellow-700'
                      : 'text-green-600 hover:text-green-700'
                  } flex items-center gap-1 disabled:opacity-50`}
                >
                  {actionLoading === job.id ? (
                    <FaSpinner className="animate-spin" />
                  ) : job.status === JobStatus.ACTIVE ? (
                    'Désactiver'
                  ) : (
                    'Activer'
                  )}
                </button>
                <button
                  onClick={() => job.id && deleteJob(job.id)}
                  disabled={actionLoading === job.id || !job.id}
                  className="text-red-600 hover:text-red-700 text-sm font-medium flex items-center gap-1 disabled:opacity-50"
                >
                  {actionLoading === job.id ? <FaSpinner className="animate-spin" /> : <FaTrash />}
                  Supprimer
                </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}