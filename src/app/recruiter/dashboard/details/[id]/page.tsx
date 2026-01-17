'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { Job, JobStatus } from '@/domain/entities/Job';
import { doc, getDoc, updateDoc, deleteDoc, collection, getDocs } from 'firebase/firestore';
import { 
  FaEdit, FaTrash, FaSpinner, 
  FaToggleOn, FaToggleOff 
} from 'react-icons/fa';
import { User } from '@/domain/entities/User';
import { db } from '@/infrastructure/firebase/config';

interface Application {
  id: string;
  jobId: string;
  candidateId: string;
  status: 'pending' | 'accepted' | 'rejected';
  appliedAt: Date;
  cvUrl?: string;
  coverLetter?: string;
  candidate?: Partial<User>;
}

export default function JobDetailsPage() {
  const router = useRouter();
  const { id } = useParams();
  const { data: session } = useSession();
  const userId = (session?.user as any)?.id;
  const userRole = (session?.user as any)?.role;

  const [job, setJob] = useState<Job | null>(null);
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'details' | 'management' | 'applications'>('details');

  // Fetch job and applications
  useEffect(() => {
    if (!id || !userId || userRole !== 'recruiter') return;

    const fetchData = async () => {
      setLoading(true);
      try {
        // Job
        const jobRef = doc(db, 'jobs', id as string);
        const jobSnap = await getDoc(jobRef);
        if (!jobSnap.exists()) throw new Error('Annonce non trouvée');

        const jobData = { id: jobSnap.id, ...jobSnap.data() } as Job;
        if (jobData.recruiterId !== userId) throw new Error('Accès non autorisé');

        setJob({
          ...jobData,
          createdAt: jobData.createdAt.toDate(),
          updatedAt: jobData.updatedAt.toDate(),
          postedAt: jobData.postedAt.toDate(),
          applicationDeadline: jobData.applicationDeadline?.toDate() || null,
        });

        // Applications
        const appsCollectionRef = collection(db, `jobs/${id}/applications`);
        const appsSnap = await getDocs(appsCollectionRef);

        const appsData: Application[] = [];
        for (const appDoc of appsSnap.docs) {
          const appData = { id: appDoc.id, ...appDoc.data() } as Application;
          if (appData.appliedAt && typeof (appData.appliedAt as any).toDate === 'function') {
            appData.appliedAt = (appData.appliedAt as any).toDate();
          }
          appsData.push(appData);
        }
        setApplications(appsData);
      } catch (err: any) {
        setError(err.message || 'Erreur lors du chargement');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [id, userId, userRole]);

  // Toggle status
  const toggleStatus = async () => {
    if (!job) return;
    setActionLoading(true);
    try {
      const newStatus = job.status === JobStatus.ACTIVE ? JobStatus.INACTIVE : JobStatus.ACTIVE;
      await updateDoc(doc(db, 'jobs', job.id), { status: newStatus, updatedAt: new Date() });
      setJob((prev) => prev ? { ...prev, status: newStatus, updatedAt: new Date() } : null);
    } catch {
      setError('Erreur mise à jour statut');
    } finally {
      setActionLoading(false);
    }
  };

  // Delete
  const handleDelete = async () => {
    if (!job || !confirm('Voulez-vous supprimer cette annonce ?')) return;
    setActionLoading(true);
    try {
      await deleteDoc(doc(db, 'jobs', job.id));
      router.push('/recruiter/dashboard');
    } catch {
      setError('Erreur suppression');
    } finally {
      setActionLoading(false);
    }
  };

  // Update application
  const updateApplicationStatus = async (appId: string, newStatus: Application['status']) => {
    setActionLoading(true);
    try {
      await updateDoc(doc(db, 'applications', appId), { status: newStatus });
      setApplications((prev) => prev.map((a) => a.id === appId ? { ...a, status: newStatus } : a));
    } catch {
      setError('Erreur mise à jour candidature');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return <div className="flex justify-center items-center h-screen"><FaSpinner className="animate-spin text-blue-600 text-3xl" /></div>;
  }
  if (error || !job) {
    return <div className="flex justify-center items-center h-screen text-red-600">{error || 'Annonce non trouvée'}</div>;
  }

  return (
    <motion.div className="max-w-7xl mx-auto p-6 bg-white rounded-2xl shadow-lg mt-8">
      <h1 className="text-3xl font-bold mb-6 text-gray-800">{job.title}</h1>

      {/* Tabs */}
      <div className="flex border-b mb-6">
        {['details', 'management', 'applications'].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab as any)}
            className={`px-6 py-2 -mb-px font-medium border-b-2 transition-colors ${
              activeTab === tab
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            {tab === 'details' && 'Détails'}
            {tab === 'management' && 'Gestion'}
            {tab === 'applications' && 'Candidatures'}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <AnimatePresence mode="wait">
        {activeTab === 'details' && (
          <motion.div
            key="details"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            transition={{ duration: 0.3 }}
            className="space-y-4"
          >
            <h2 className="text-xl font-semibold">Informations générales</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p><b>Type:</b> {job.jobType}</p>
                <p><b>Statut:</b> {job.status}</p>
                <p><b>Visibilité:</b> {job.visibility}</p>
                <p><b>Salaire:</b> {job.salary || 'Non spécifié'}</p>
                <p><b>Date limite:</b> {job.applicationDeadline?.toLocaleDateString() || 'Aucune'}</p>
              </div>
              <div>
                <p><b>Lieu:</b> {job.location?.city || 'N/A'}</p>
                <p><b>Télétravail:</b> {job.isRemote ? 'Oui' : 'Non'}</p>
                <p><b>Créé le:</b> {job.createdAt.toLocaleDateString()}</p>
              </div>
            </div>
            <h3 className="text-lg font-medium mt-4">Description</h3>
            <p>{job.description}</p>
          </motion.div>
        )}

        {activeTab === 'management' && (
          <motion.div
            key="management"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
            className="space-y-4"
          >
            <h2 className="text-xl font-semibold">Gestion</h2>
            <div className="flex gap-4">
              <Link href={`/recruiter/dashboard/edit/${job.id}`} className="bg-blue-600 text-white px-4 py-2 rounded flex items-center gap-2 hover:bg-blue-700">
                <FaEdit /> Modifier
              </Link>
              <button onClick={toggleStatus} className="bg-yellow-600 text-white px-4 py-2 rounded flex items-center gap-2 hover:bg-yellow-700">
                {job.status === JobStatus.ACTIVE ? <FaToggleOff /> : <FaToggleOn />}
                {job.status === JobStatus.ACTIVE ? 'Désactiver' : 'Activer'}
              </button>
              <button onClick={handleDelete} className="bg-red-600 text-white px-4 py-2 rounded flex items-center gap-2 hover:bg-red-700">
                <FaTrash /> Supprimer
              </button>
            </div>
          </motion.div>
        )}

        {activeTab === 'applications' && (
          <motion.div
            key="applications"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3 }}
          >
            <h2 className="text-xl font-semibold mb-4">Candidatures</h2>
            {applications.length === 0 ? (
              <p>Aucune candidature</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border">
                  <thead className="bg-gray-100">
                    <tr>
                      <th className="p-2 border">Candidat</th>
                      <th className="p-2 border">Statut</th>
                      <th className="p-2 border">Date</th>
                      <th className="p-2 border">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {applications.map((app) => (
                      <tr key={app.id} className="hover:bg-gray-50">
                        <td className="p-2 border">
                          {app.candidate ? `${app.candidate.firstName} ${app.candidate.lastName}` : (app?.candidate as any)?.fullName}
                        </td>
                        <td className="p-2 border">{app.status}</td>
                        <td className="p-2 border">{app.appliedAt.toLocaleDateString()}</td>
                        <td className="p-2 border flex gap-2">
                          <select
                            value={app.status}
                            onChange={(e) => updateApplicationStatus(app.id, e.target.value as any)}
                            className="border rounded p-1"
                          >
                            <option value="pending">En attente</option>
                            <option value="accepted">Acceptée</option>
                            <option value="rejected">Rejetée</option>
                          </select>
                          {app.cvUrl && <a href={app.cvUrl} target="_blank" className="text-blue-600">CV</a>}
                          {app.coverLetter && <button className="text-blue-600">Lettre</button>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
