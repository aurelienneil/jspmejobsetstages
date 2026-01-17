'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/infrastructure/firebase/config';
import { Job, JobType, SalaryType, WeekDay } from '@/domain/entities/Job';
import { useSession } from 'next-auth/react';
import { useAlert } from '@/presentation/components/AlertProvider';
import { submitApplication } from './apply';
import { FaMapMarkerAlt, FaMoneyBillWave, FaClock, FaBriefcase, FaUser, FaBook, FaCalendar, FaPhone, FaEnvelope, FaTags, FaSpinner, FaStar } from 'react-icons/fa';
import { translations } from './translation';

const t = translations.fr;

export default function JobDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { data: session, status } = useSession();
  const { showAlert } = useAlert();
  const isAuthenticated = status === 'authenticated';
  const userId = (session?.user as any)?.id;
  const userRole = (session?.user as any)?.role;

  const [job, setJob] = useState<Job | null>(null);
  const [loadingJob, setLoadingJob] = useState(true);
  const [loadingApply, setLoadingApply] = useState(false);
  const [hasApplied, setHasApplied] = useState(false);
  const [coverLetter, setCoverLetter] = useState<string>();
  const [isOffline, setIsOffline] = useState(false);

  // Fetch job
  useEffect(() => {
    const fetchJob = async () => {
      setLoadingJob(true);
      try {
        const jobId = params.id as string;
        if (!jobId) {
          showAlert(t.job_not_found || 'Offre introuvable.', 'error');
          return;
        }

        const jobDoc = await getDoc(doc(db, 'jobs', jobId));
        if (!jobDoc.exists()) {
          showAlert(t.job_not_found || 'Offre introuvable.', 'error');
          setJob(null);
          return;
        }
        const jobData = { id: jobDoc.id, ...jobDoc.data() } as Job;
        jobData.createdAt = jobData.createdAt ? new Date(jobData.createdAt.seconds*1000) : new Date();
        jobData.updatedAt = jobData.updatedAt ? new Date(jobData.updatedAt.seconds*1000) : new Date();
        jobData.postedAt = jobData.postedAt ? new Date(jobData.postedAt.seconds*1000) : new Date();
        jobData.applicationDeadline = jobData.applicationDeadline ? new Date(jobData.applicationDeadline.seconds*1000) : undefined;
        setJob(jobData);
        if (jobData && userId && isAuthenticated && userRole === 'candidate') {
          const res = await fetch(`/api/jobs/${jobId}/applications/check?userId=${userId}`);
          const data = await res.json();
          if (data.error) {
            showAlert(data.error, 'error');
          } else {
            setHasApplied(data.hasApplied || false);
          }
        }
      } catch (err: any) {
        if (err.code === 'unavailable') {
          setIsOffline(true);
          showAlert(t.offline || 'Vous êtes hors ligne. Certaines données peuvent ne pas être disponibles.', 'info');
        } else {
          showAlert(err.message || t.job_load_error || 'Erreur lors du chargement de l’offre.', 'error');
        }
        console.error(err);
      } finally {
        setLoadingJob(false);
      }
    };
    fetchJob();
  }, [params.id, userId, isAuthenticated, userRole, showAlert]);

  // Apply
  const handleApply = async () => {
    if (!isAuthenticated) {
      showAlert(t.unauthorized || 'Vous devez être connecté pour postuler.', 'error');
      return;
    }
    if (userRole !== 'candidate') {
      showAlert(t.job_only_candidates || 'Seuls les candidats peuvent postuler.', 'error');
      return;
    }
    if (!job) return;

    try {
      setLoadingApply(true);
      const application = await submitApplication({
        jobId: job.id,
        candidateId: userId!,
        coverLetter,
      });
      setHasApplied(true);
      showAlert(t.job_application_success || 'Votre candidature a été soumise !', 'success');
      console.log('Candidature créée :', application);
    } catch (err: any) {
      showAlert(err.message || t.job_application_error || 'Impossible de postuler.', 'error');
    } finally {
      setLoadingApply(false);
    }
  };

  // Format salary
  const formatSalary = (job: Job): string => {
    const min = (job as any).salaryMin as number | undefined | null;
    const max = (job as any).salaryMax as number | undefined | null;
    const sType = job.salaryType ? ` ${String(job.salaryType).toLowerCase()}` : '';
    if (min && max) return `${min.toLocaleString('fr-FR')} - ${max.toLocaleString('fr-FR')} FCFA${sType}`;
    if (min && !max) return `À partir de ${min.toLocaleString('fr-FR')} FCFA${sType}`;
    if (!min && max) return `Jusqu’à ${max.toLocaleString('fr-FR')} FCFA${sType}`;
    if (job.salaryType === SalaryType.NONE ) {
      return 'Bénévolat / Non rémunéré';
    }
    return job.salaryType === SalaryType.NEGOTIABLE ? 'Négociable' : 'Non spécifié';
  };

  // Format days
  const formatDays = (days: WeekDay[] | null | undefined): string => {
    if (!days || days.length === 0) return 'Non spécifié';
    return days.join(', ');
  };

  if (loadingJob || status === 'loading') {
    return (
      <section className="min-h-screen bg-gray-100 flex items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          className="w-10 h-10 border-3 border-blue-600 border-t-transparent rounded-full"
        />
      </section>
    );
  }

  if (!job) {
    return (
      <section className="min-h-screen bg-gray-100 flex items-center justify-center">
        <p className="text-gray-600 text-lg font-medium">{t.job_not_found || 'Offre introuvable.'}</p>
      </section>
    );
  }

  return (
    <section className="min-h-screen bg-gray-100">
      <div className="container mx-auto px-4 py-10 max-w-7xl">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          {/* Mode hors ligne */}
          {isOffline && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="bg-yellow-50 border-l-4 border-yellow-400 text-yellow-800 p-4 rounded-r-lg mb-6"
            >
              {t.offline}
            </motion.div>
          )}

          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-semibold text-gray-900">{job.title}</h1>
            <div className="flex flex-wrap items-center gap-4 mt-3">
              <p className="text-gray-600 text-sm">
                {job.companyId ? `Entreprise: ${job.companyId}` : 'Recruteur individuel'} | Publié le{' '}
                {new Date(job.postedAt).toLocaleDateString('fr-FR')}
                {job.jobType === JobType.INTERNSHIP && ' | Stage'}
              </p>
              {job.featured && (
                <span className="inline-block px-3 py-1 text-xs font-medium bg-blue-50 text-blue-600 flex-row rounded-full">
                  {t.job_featured || 'cet utilisateur est Mis en avant'}
                </span>
              )}
              {job.isSponsored && (
                <span className="inline-block px-3 py-1 text-xs font-medium bg-emerald-50 text-emerald-600 rounded-full">
                  <FaStar className="text-yellow-500" />
                  {t.job_sponsored || 'Sponsorisé'}
                </span>
              )}
            </div>
          </div>

          {/* Content */}
          <div className="flex flex-col lg:flex-row gap-8">
            {/* Main details */}
            <div className="lg:w-2/3 space-y-8">
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-3">{t.job_description || 'Description'}</h2>
                <p className="text-gray-600 leading-relaxed">{job.description}</p>
              </div>
              {job.responsibilities && job.responsibilities.length > 0 && (
                <div className="bg-white rounded-lg shadow-sm p-6">
                  <h2 className="text-xl font-semibold text-gray-900 mb-3">{t.job_responsibilities || 'Responsabilités'}</h2>
                  <ul className="list-disc pl-5 text-gray-600 space-y-2">
                    {job.responsibilities.map((r, idx) => (
                      <li key={idx}>{r}</li>
                    ))}
                  </ul>
                </div>
              )}
              {job.requirements && job.requirements.length > 0 && (
                <div className="bg-white rounded-lg shadow-sm p-6">
                  <h2 className="text-xl font-semibold text-gray-900 mb-3">{t.job_requirements || 'Exigences'}</h2>
                  <ul className="list-disc pl-5 text-gray-600 space-y-2">
                    {job.requirements.map((req, idx) => (
                      <li key={idx}>{req}</li>
                    ))}
                  </ul>
                </div>
              )}
              {job.skills && job.skills.length > 0 && (
                <div className="bg-white rounded-lg shadow-sm p-6">
                  <h2 className="text-xl font-semibold text-gray-900 mb-3">{t.job_skills || 'Compétences'}</h2>
                  <ul className="flex flex-wrap gap-2">
                    {job.skills.map((skill, idx) => (
                      <li key={idx} className="px-3 py-1 bg-gray-100 text-sm rounded-full text-gray-700">
                        {skill}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {job.employmentBenefits && job.employmentBenefits.length > 0 && (
                <div className="bg-white rounded-lg shadow-sm p-6">
                  <h2 className="text-xl font-semibold text-gray-900 mb-3">{t.job_benefits || 'Avantages'}</h2>
                  <ul className="list-disc pl-5 text-gray-600 space-y-2">
                    {job.employmentBenefits.map((benefit, idx) => (
                      <li key={idx}>{benefit}</li>
                    ))}
                  </ul>
                </div>
              )}
              {job.tags && job.tags.length > 0 && (
                <div className="bg-white rounded-lg shadow-sm p-6">
                  <h2 className="text-xl font-semibold text-gray-900 mb-3">{t.job_tags || 'Tags'}</h2>
                  <ul className="flex flex-wrap gap-2">
                    {job.tags.map((tag, idx) => (
                      <li key={idx} className="px-3 py-1 bg-blue-50 text-sm rounded-full text-blue-600">
                        {tag}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {(job.hoursPerWeek || job.availableDays || job.positionsAvailable || job.minAge || job.maxAge || job.educationLevel || job.permitBRequired || job.bafaRequired || job.experienceRequired || job.missionType || (job.recruiterContact && job.showRecruiterContact) || job.socialMetrics) && (
                <div className="bg-white rounded-lg shadow-sm p-6">
                  <h2 className="text-xl font-semibold text-gray-900 mb-3">Détails supplémentaires</h2>
                  <div className="space-y-4">
                    {job.hoursPerWeek && (
                      <div className="flex items-center gap-2">
                        <FaClock className="text-gray-500" />
                        <p className="text-gray-600">
                          <span className="font-medium">{t.job_hours_per_week || 'Heures par semaine'} :</span> {job.hoursPerWeek} heures
                        </p>
                      </div>
                    )}
                    {job.availableDays && job.availableDays.length > 0 && (
                      <div className="flex items-center gap-2">
                        <FaCalendar className="text-gray-500" />
                        <p className="text-gray-600">
                          <span className="font-medium">{t.job_available_days || 'Jours disponibles'} :</span> {formatDays(job.availableDays)}
                        </p>
                      </div>
                    )}
                    {job.positionsAvailable && (
                      <div className="flex items-center gap-2">
                        <FaBriefcase className="text-gray-500" />
                        <p className="text-gray-600">
                          <span className="font-medium">{t.job_positions || 'Postes disponibles'} :</span> {job.positionsAvailable}
                        </p>
                      </div>
                    )}
                    {(job.minAge || job.maxAge) && (
                      <div className="flex items-center gap-2">
                        <FaUser className="text-gray-500" />
                        <p className="text-gray-600">
                          <span className="font-medium">{t.job_age_range || 'Âge requis'} :</span>{' '}
                          {job.minAge && job.maxAge ? `${job.minAge} - ${job.maxAge} ans` : job.minAge ? `Min ${job.minAge} ans` : `Max ${job.maxAge} ans`}
                        </p>
                      </div>
                    )}
                    {job.educationLevel && (
                      <div className="flex items-center gap-2">
                        <FaBook className="text-gray-500" />
                        <p className="text-gray-600">
                          <span className="font-medium">{t.job_education || 'Niveau d’études'} :</span> {job.educationLevel}
                        </p>
                      </div>
                    )}
                    {(job.permitBRequired || job.bafaRequired || job.experienceRequired) && (
                      <div>
                        <div className="flex items-center gap-2">
                          <FaBook className="text-gray-500" />
                          <h3 className="text-gray-600 font-medium">{t.job_additional_requirements || 'Exigences supplémentaires'} :</h3>
                        </div>
                        <ul className="list-disc pl-8 mt-2 text-gray-600 space-y-1">
                          {job.permitBRequired && <li>Permis B requis</li>}
                          {job.bafaRequired && <li>BAFA requis</li>}
                          {job.experienceRequired && <li>{job.experienceRequired}</li>}
                        </ul>
                      </div>
                    )}
                    {job.missionType && (
                      <div className="flex items-center gap-2">
                        <FaBriefcase className="text-gray-500" />
                        <p className="text-gray-600">
                          <span className="font-medium">{t.job_mission_type || 'Type de mission'} :</span> {job.missionType}
                        </p>
                      </div>
                    )}
                    {job.recruiterContact && job.showRecruiterContact && (job.recruiterContact.email || job.recruiterContact.phone) && (
                      <div>
                        <div className="flex items-center gap-2">
                          <FaUser className="text-gray-500" />
                          <h3 className="text-gray-600 font-medium">{t.job_recruiter_contact || 'Contact recruteur'} :</h3>
                        </div>
                        <div className="pl-8 mt-2 space-y-1 text-gray-600">
                          {job.recruiterContact.email && (
                            <span className="flex items-center gap-2">
                              <FaEnvelope className="text-gray-500" /> <a href={`mailto:${job.recruiterContact.email}`} className="text-blue-600 hover:underline">{job.recruiterContact.email}</a>
                            </span>
                          )}
                          {job.recruiterContact.phone && (
                            <span className="flex items-center gap-2">
                              <FaPhone className="text-gray-500" /> <a href={`tel:${job.recruiterContact.phone}`} className="text-blue-600 hover:underline">{job.recruiterContact.phone}</a>
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                    {job.socialMetrics && (job.socialMetrics.likes || job.socialMetrics.comments || job.socialMetrics.shares || job.socialMetrics.bookmarks) && (
                      <div className="flex items-center gap-2">
                        <FaTags className="text-gray-500" />
                        <p className="text-gray-600">
                          <span className="font-medium">{t.job_social_metrics || 'Métriques sociales'} :</span>{' '}
                          {job.socialMetrics.likes ? `${job.socialMetrics.likes} likes, ` : ''}
                          {job.socialMetrics.comments ? `${job.socialMetrics.comments} commentaires, ` : ''}
                          {job.socialMetrics.shares ? `${job.socialMetrics.shares} partages, ` : ''}
                          {job.socialMetrics.bookmarks ? `${job.socialMetrics.bookmarks} favoris` : ''}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}
              {isAuthenticated && userRole === 'candidate' && (
                <div className="bg-white rounded-lg shadow-sm p-6">
                  <h2 className="text-xl font-semibold text-gray-900 mb-3">{t.job_cover_letter || 'Lettre de motivation'}</h2>
                  <textarea
                    className="w-full border border-gray-200 rounded-lg p-3 text-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    rows={5}
                    value={coverLetter}
                    onChange={(e) => setCoverLetter(e.target.value)}
                    placeholder={t.job_cover_letter_placeholder || 'Rédigez votre lettre de motivation ici...'}
                  />
                </div>
              )}
            </div>

            {/* Sidebar */}
            <motion.aside
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="lg:w-1/3 bg-white rounded-lg shadow-sm p-6 lg:sticky lg:top-24 space-y-6"
            >
              <div>
                <h3 className="text-lg font-medium text-gray-900 flex items-center gap-2">
                  <FaBriefcase className="text-gray-500" /> {t.job_type || 'Type de contrat'}
                </h3>
                <p className="text-gray-600 mt-1">{job.jobType === JobType.INTERNSHIP ? 'Stage' : job.jobType || 'Non spécifié'}</p>
              </div>
              <div>
                <h3 className="text-lg font-medium text-gray-900 flex items-center gap-2">
                  <FaMoneyBillWave className="text-gray-500" /> {t.job_salary || 'Rémunération'}
                </h3>
                <p className="text-gray-600 mt-1">{formatSalary(job)}</p>
              </div>
              <div>
                <h3 className="text-lg font-medium text-gray-900 flex items-center gap-2">
                  <FaMapMarkerAlt className="text-gray-500" /> {t.job_location || 'Localisation'}
                </h3>
                <p className="text-gray-600 mt-1">
                  {job.location?.city || ''}
                  {job.location?.neighborhood ? `, ${job.location.neighborhood}` : ''}{' '}
                  {job.location?.country ? `(${job.location.country})` : ''}
                  {job.location?.remote ? ' (Télétravail possible)' : ''}
                </p>
              </div>
              <div>
                <h3 className="text-lg font-medium text-gray-900 flex items-center gap-2">
                  <FaCalendar className="text-gray-500" /> {t.job_deadline || 'Date limite'}
                </h3>
                <p className="text-gray-600 mt-1">
                  {job.applicationDeadline ? new Date(job.applicationDeadline).toLocaleDateString('fr-FR') : 'Non spécifiée'}
                </p>
              </div>
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <button
                  onClick={handleApply}
                  disabled={hasApplied || loadingApply || !isAuthenticated || userRole !== 'candidate'}
                  className={`w-full px-4 py-3 text-white text-center rounded-lg font-medium ${
                    hasApplied || !isAuthenticated || userRole !== 'candidate' || loadingApply
                      ? 'bg-gray-300 cursor-not-allowed'
                      : 'bg-blue-600 hover:bg-blue-700'
                  }`}
                >
                  {loadingApply ? (
                    <>
                      <FaSpinner className="animate-spin inline mr-2" /> {t.job_applying || 'Chargement...'}
                    </>
                  ) : hasApplied ? (
                    t.job_already_applied || 'Vous avez déjà postulé'
                  ) : !isAuthenticated ? (
                    t.job_login_to_apply || 'Connectez-vous pour postuler'
                  ) : userRole !== 'candidate' ? (
                    t.job_only_candidates || 'Seuls les candidats peuvent postuler'
                  ) : (
                    t.job_apply || 'Postuler'
                  )}
                </button>
              </motion.div>
            </motion.aside>
          </div>
        </motion.div>
      </div>
    </section>
  );
}