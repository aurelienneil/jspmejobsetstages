'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { FaArrowLeft, FaBriefcase, FaEye } from 'react-icons/fa';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { translations as dashboardTranslations } from '@/app/translations/dashboard';

// ✅ On définit le type possible d'un Timestamp Firebase
interface FirebaseTimestamp {
  seconds: number;
  nanoseconds?: number;
}

const formatFirebaseDate = (dateValue: any): string => {
  if (!dateValue) return "Date inconnue";

  let parsedDate: Date | null = null;

  // 🔥 Cas Firebase : {_seconds, _nanoseconds}
  if (typeof dateValue === "object" && "_seconds" in dateValue && typeof dateValue._seconds === "number") {
    parsedDate = new Date(dateValue._seconds * 1000);
  }

  // Chaîne ISO
  else if (typeof dateValue === "string") {
    parsedDate = new Date(dateValue);
  }

  // Timestamp en millisecondes
  else if (typeof dateValue === "number") {
    parsedDate = new Date(dateValue);
  }

  // Déjà un objet Date
  else if (dateValue instanceof Date) {
    parsedDate = dateValue;
  }

  // Si la date est invalide
  if (!parsedDate || isNaN(parsedDate.getTime())) return "Date inconnue";

  // Formatage lisible en français
  return format(parsedDate, "d MMMM yyyy", { locale: fr });
};


const t = dashboardTranslations.fr;

interface Timestamp {
  seconds: number;
  nanoseconds: number;
}

interface Application {
  id: string;
  jobId: string;
  status: 'pending' | 'accepted' | 'rejected';
  appliedAt:  Date;
  coverLetter?: string;
  cvUrl?: string;
  rate?: number | null;
  comments?: string | null;
  jobTitle?: string;
  companyId?: string | null;
}

interface Job {
  id: string;
  title: string;
  companyId?: string;
}

export default function ApplicationsTab() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openApplicationId, setOpenApplicationId] = useState<string | null>(null);
  const [onething,setonething]=useState()
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const res = await fetch('/api/application');
        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || t.server_error);
        }
        const data = await res.json();
        await setApplications(data.applications as Application[])
        setonething(data.applications)
        setJobs(data.jobs || []);
      } catch (err: any) {
        console.error('[ApplicationsTab] Erreur:', err);
        setError(err.message || t.server_error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const toggleAccordion = (id: string) => {
    setOpenApplicationId(openApplicationId === id ? null : id);
  };

  const statusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'accepted':
        return 'bg-green-100 text-green-800';
      case 'rejected':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const formatDate = (date: string) => {
    try {
      return format(new Date(date), 'd MMMM yyyy', { locale: fr });
    } catch {
      return t.invalid_date;
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-red-600 mb-4">{error}</p>
        <Link
          href="/jobs"
          className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-800 text-sm font-medium"
        >
          <FaArrowLeft className="w-4 h-4" />
          {t.back_to_jobs}
        </Link>
      </div>
    );
  }

  if (applications.length === 0) {
    return (
      <div className="text-center py-12">
        <FaBriefcase className="w-12 h-12 text-blue-600 mx-auto mb-4" />
        <p className="text-gray-500 mb-4">{t.no_applications}</p>
        <Link
          href="/jobs"
          className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-800 text-sm font-medium"
        >
          <FaArrowLeft className="w-4 h-4" />
          {t.back_to_jobs}
        </Link>
      </div>
    );
  }

  return (
    <ul className="space-y-4 px-4 sm:px-6 lg:px-8">
      {applications.map((app) => {
        const job = jobs.find((j) => j.id === app.jobId);
        return (
          <motion.li
            key={app.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="bg-white rounded-lg shadow-md border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow"
          >
            <button
              className="w-full text-left px-6 py-4 flex justify-between items-center"
              onClick={() => toggleAccordion(app.id)}
            >
              <div>
                <p className="text-base font-semibold text-gray-900">
                  {job ? job.title : app.jobTitle || t.job_not_found}
                </p>
                <p className="text-sm text-gray-500 mt-1">
{t.applied_at}: {formatFirebaseDate(app.appliedAt)}


                </p>
              </div>
              <span
                className={`px-3 py-1 text-xs font-medium rounded-full ${statusColor(
                  app.status
                )}`}
              >
                {app.status === 'pending'
                  ? t.status_pending
                  : app.status === 'accepted'
                  ? t.status_accepted
                  : t.status_rejected}
              </span>
            </button>

            <AnimatePresence>
              {openApplicationId === app.id && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.3 }}
                  className="px-6 py-4 border-t border-gray-200 bg-gray-50"
                >
                  {app.coverLetter && (
                    <p className="text-sm mb-2">
                      <span className="font-semibold">{t.cover_letter}:</span>{' '}
                      {app.coverLetter}
                    </p>
                  )}
                  {app.cvUrl && (
                    <a
                      href={app.cvUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline text-sm mb-2 block"
                    >
                      {t.view_cv}
                    </a>
                  )}
                  {app.rate && (
                    <p className="text-sm text-gray-700 mb-2">
                      <span className="font-semibold">{t.rating}:</span> {app.rate}/5
                    </p>
                  )}
                  {app.comments && (
                    <p className="text-sm text-gray-700 mb-2">
                      <span className="font-semibold">{t.comments}:</span>{' '}
                      {app.comments}
                    </p>
                  )}
                  {job && (
                    <Link
                      href={`/jobs/${app.jobId}`}
                      className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm mt-2"
                    >
                      <FaEye className="w-4 h-4" />
                      {t.view_job}
                    </Link>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.li>
        );
      })}
    </ul>
  );
}