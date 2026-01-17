// @ts-nocheck
'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { motion, AnimatePresence } from 'framer-motion';
import { Job, JobType, SalaryType, Media, WeekDay } from '@/domain/entities/Job';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { Timestamp } from 'firebase/firestore';
import { FaSpinner, FaUpload, FaPlus, FaTrash, FaExclamationCircle, FaChevronDown, FaChevronUp } from 'react-icons/fa';
import { db, storage } from '@/infrastructure/firebase/config';
import { translations } from './translation';
import { useAlert } from '@/presentation/components/AlertProvider';
import 'react-phone-input-2/lib/style.css';
import { Country, City } from "country-state-city";

const t = translations.fr;

export default function EditJobPage() {
  const router = useRouter();
  const { id } = useParams();
  const { data: session, status } = useSession();
  const { showAlert } = useAlert();
  const userId = (session?.user as any)?.id;
  const userRole = (session?.user as any)?.role;

  // État du formulaire
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    responsibilities: [''],
    requirements: [''],
    skills: [''],
    jobType: JobType.FULL_TIME,
    salaryMin: null as number | null,
    salaryMax: null as number | null,
    salaryType: SalaryType.MONTHLY,
    country: '',
    city: '',
    neighborhood: '',
    duration: '',
    hoursPerWeek: null as number | null,
    applicationDeadline: '',
    isRemote: false,
    employmentBenefits: [''],
    tags: [''] as string[],
    searchKeywords: [''] as string[],
    positionsAvailable: null as number | null,
    minAge: null as number | null,
    maxAge: null as number | null,
    educationLevel: '',
    permitBRequired: false,
    bafaRequired: false,
    experienceRequired: '',
    missionType: '',
    availableDays: [] as WeekDay[],
    recruiterContact: { email: '', phone: '' } as { email: string; phone: string },
    showRecruiterContact: false,
    media: [] as Media[],
  });

  interface Option {
    id: string;
    name: string;
  }

  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [loading, setLoading] = useState(true);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [countries, setCountries] = useState<Option[]>([]);
  const [availableCities, setAvailableCities] = useState<Option[]>([]);
  const [accordionOpen, setAccordionOpen] = useState(false);

  // Charger les pays au montage
  useEffect(() => {
    const fetchCountries = async () => {
      try {
        const allCountries = Country.getAllCountries().map((c) => ({
          id: c.isoCode,
          name: c.name,
        }));
        setCountries(allCountries);
      } catch (err) {
        console.error('Erreur lors du chargement des pays:', err);
        showAlert('Erreur lors du chargement des pays.', 'error');
      }
    };
    fetchCountries();
  }, [showAlert]);

  // Mettre à jour les villes disponibles
  useEffect(() => {
    const fetchCities = async () => {
      if (!formData.country) {
        setAvailableCities([]);
        return;
      }

      try {
        const selectedCountry = countries.find((c) => c.name === formData.country);
        if (selectedCountry) {
          const citiesList = City.getCitiesOfCountry(selectedCountry.id)?.map((c) => ({
            id: c.name,
            name: c.name,
          })) || [];
          setAvailableCities(citiesList);
        } else {
          setAvailableCities([]);
        }
      } catch (err) {
        console.error('Erreur lors du chargement des villes:', err);
        showAlert('Erreur lors du chargement des villes.', 'error');
      }
    };

    fetchCities();
  }, [formData.country, countries, showAlert]);

  // Fetch job data
  useEffect(() => {
    if (status === 'loading' || !id || !userId || userRole !== 'recruiter') return;

    const fetchJob = async () => {
      setLoading(true);
      setErrors({});
      try {
        const jobRef = doc(db, 'jobs', id as string);
        const jobSnap = await getDoc(jobRef);
        if (!jobSnap.exists()) {
          setErrors({ general: 'Annonce non trouvée.' });
          setLoading(false);
          return;
        }
        const jobData = jobSnap.data() as Job;
        if (jobData.recruiterId !== userId) {
          setErrors({ general: 'Vous n’êtes pas autorisé à modifier cette annonce.' });
          setLoading(false);
          return;
        }

        // Validate and convert applicationDeadline
        let applicationDeadline = '';
        if (jobData.applicationDeadline) {
          let date: Date | null = null;
          if (jobData.applicationDeadline instanceof Timestamp) {
            date = jobData.applicationDeadline.toDate();
          } else if (jobData.applicationDeadline instanceof Date) {
            date = jobData.applicationDeadline;
          } else if (typeof jobData.applicationDeadline === 'string' && !isNaN(Date.parse(jobData.applicationDeadline))) {
            date = new Date(jobData.applicationDeadline);
          } else {
            console.warn('Invalid applicationDeadline:', jobData.applicationDeadline);
          }
          if (date && !isNaN(date.getTime())) {
            applicationDeadline = date.toISOString().split('T')[0];
          }
        }

        setFormData({
          title: jobData.title || '',
          description: jobData.description || '',
          responsibilities: jobData.responsibilities?.length ? jobData.responsibilities : [''],
          requirements: jobData.requirements?.length ? jobData.requirements : [''],
          skills: jobData.skills?.length ? jobData.skills : [''],
          jobType: jobData.jobType || JobType.FULL_TIME,
          salaryMin: jobData.salary ?? null,
          salaryMax: jobData.salary ?? null,
          salaryType: jobData.salaryType || SalaryType.MONTHLY,
          country: jobData.location?.country || '',
          city: jobData.location?.city || '',
          neighborhood: jobData.location?.neighborhood || '',
          duration: jobData.duration || '',
          hoursPerWeek: jobData.hoursPerWeek ?? null,
          applicationDeadline,
          isRemote: jobData.location?.remote || false,
          employmentBenefits: jobData.employmentBenefits?.length ? jobData.employmentBenefits : [''],
          tags: jobData.tags?.length ? jobData.tags : [''],
          searchKeywords: jobData.searchKeywords?.length ? jobData.searchKeywords : [''],
          positionsAvailable: jobData.positionsAvailable ?? null,
          minAge: jobData.minAge ?? null,
          maxAge: jobData.maxAge ?? null,
          educationLevel: jobData.educationLevel || '',
          permitBRequired: jobData.permitBRequired || false,
          bafaRequired: jobData.bafaRequired || false,
          experienceRequired: jobData.experienceRequired || '',
          missionType: jobData.missionType || '',
          availableDays: jobData.availableDays || [],
          recruiterContact: jobData.recruiterContact || { email: '', phone: '' },
          showRecruiterContact: jobData.showRecruiterContact || false,
          media: jobData.media || [],
        });
      } catch (err: any) {
        setErrors({ general: 'Erreur lors du chargement de l’annonce.' });
        console.error('Fetch job error:', err, 'jobId:', id);
      } finally {
        setLoading(false);
      }
    };

    fetchJob();
  }, [id, userId, userRole, status, showAlert]);

  // Validation function
  const validateForm = () => {
    const newErrors: { [key: string]: string } = {};

    if (!formData.title.trim()) newErrors.title = 'Le titre est requis.';
    if (!formData.description.trim()) newErrors.description = 'La description est requise.';
    if (formData.salaryMin && formData.salaryMin <= 0) newErrors.salaryMin = 'Le salaire minimum doit être positif.';
    if (formData.salaryMax && formData.salaryMax <= 0) newErrors.salaryMax = 'Le salaire maximum doit être positif.';
    if (formData.salaryMin && formData.salaryMax && formData.salaryMin > formData.salaryMax) newErrors.salaryMax = 'Le salaire maximum doit être supérieur au minimum.';
    if (formData.applicationDeadline && new Date(formData.applicationDeadline) < new Date()) newErrors.applicationDeadline = 'La date limite doit être dans le futur.';
    if (!formData.country) newErrors.country = 'Le pays est requis.';
    if (formData.country && !formData.city) newErrors.city = 'La ville est requise si un pays est sélectionné.';
    if (formData.duration && !/^\d+\s*(mois|ans|semaines|jours)$/i.test(formData.duration)) newErrors.duration = 'La durée doit être au format "nombre unité" (ex: "3 mois").';
    if (formData.hoursPerWeek && formData.hoursPerWeek <= 0) newErrors.hoursPerWeek = 'Le nombre d’heures par semaine doit être positif.';
    if (formData.positionsAvailable && formData.positionsAvailable <= 0) newErrors.positionsAvailable = 'Le nombre de postes doit être positif.';
    if (formData.minAge && formData.minAge < 16) newErrors.minAge = 'L’âge minimum doit être d’au moins 16 ans.';
    if (formData.maxAge && formData.maxAge > 100) newErrors.maxAge = 'L’âge maximum doit être inférieur à 100 ans.';
    if (formData.minAge && formData.maxAge && formData.minAge > formData.maxAge) newErrors.maxAge = 'L’âge maximum doit être supérieur à l’âge minimum.';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Handle input changes
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: name.includes('Age') || name === 'hoursPerWeek' || name === 'positionsAvailable' ? (value ? parseInt(value) : null) : value }));
    setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  // Handle array field changes
  const handleArrayChange = (field: keyof typeof formData, index: number, value: string) => {
    setFormData((prev) => {
      const newArray = [...(prev[field] as string[])];
      newArray[index] = value;
      return { ...prev, [field]: newArray };
    });
  };

  // Add new item to array fields
  const addArrayItem = (field: keyof typeof formData) => {
    setFormData((prev) => ({
      ...prev,
      [field]: [...(prev[field] as string[]), ''],
    }));
  };

  // Remove item from array fields
  const removeArrayItem = (field: keyof typeof formData, index: number) => {
    setFormData((prev) => ({
      ...prev,
      [field]: (prev[field] as string[]).filter((_, i) => i !== index),
    }));
  };

  // Handle day toggle
  const handleDayToggle = (day: WeekDay) => {
    setFormData((prev) => ({
      ...prev,
      availableDays: prev.availableDays.includes(day)
        ? prev.availableDays.filter((d) => d !== day)
        : [...prev.availableDays, day],
    }));
  };

  // Handle recruiter contact changes
  const handleContactChange = (name: 'email' | 'phone', value: string) => {
    setFormData((prev) => ({
      ...prev,
      recruiterContact: { ...prev.recruiterContact, [name]: value },
    }));
  };

  // Handle file upload for media
  const handleMediaUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploadingMedia(true);
    try {
      const uploadedMedia: Media[] = [];
      for (const file of Array.from(files)) {
        if (file.size > 5 * 1024 * 1024) {
          setErrors((prev) => ({ ...prev, media: 'Les fichiers ne doivent pas dépasser 5 Mo.' }));
          continue;
        }
        const storageRef = ref(storage, `job-media/${Date.now()}_${file.name}`);
        const snapshot = await uploadBytes(storageRef, file);
        const url = await getDownloadURL(snapshot.ref);
        uploadedMedia.push({
          url,
          type: file.type.startsWith('image') ? 'image' : file.type.startsWith('video') ? 'video' : 'document',
          description: '',
        });
      }
      setFormData((prev) => ({
        ...prev,
        media: [...prev.media, ...uploadedMedia],
      }));
      setErrors((prev) => ({ ...prev, media: '' }));
    } catch (err: any) {
      setErrors((prev) => ({ ...prev, media: 'Erreur lors du téléchargement des fichiers.' }));
      console.error('Media upload error:', err);
    } finally {
      setUploadingMedia(false);
    }
  };

  // Form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !id || userRole !== 'recruiter') {
      setErrors({ general: 'Vous devez être connecté en tant que recruteur pour modifier une annonce.' });
      return;
    }

    if (!validateForm()) return;

    setLoading(true);
    setErrors({});

    try {
      const updatedJob: Partial<Job> = {
        title: formData.title,
        description: formData.description,
        responsibilities: formData.responsibilities.filter((r) => r.trim() !== ''),
        requirements: formData.requirements.filter((r) => r.trim() !== ''),
        skills: formData.skills.filter((s) => s.trim() !== ''),
        jobType: formData.jobType,
        salaryMin: formData.salaryMin  ?? null,
        salaryMax: formData.salaryMax ?? null,
        salaryType: formData.salaryType,
        location: {
          city: formData.city || '',
          country: formData.country || '',
          neighborhood: formData.neighborhood || '',
          remote: formData.isRemote,
        },
        duration: formData.duration.trim() || '',
        hoursPerWeek: formData.hoursPerWeek ?? null,
        applicationDeadline: formData.applicationDeadline ? new Date(formData.applicationDeadline) : null,
        updatedAt: new Date(),
        tags: formData.tags.filter((t) => t.trim() !== ''),
        searchKeywords: formData.searchKeywords.filter((k) => k.trim() !== ''),
        media: formData.media,
        employmentBenefits: formData.employmentBenefits.filter((b) => b.trim() !== ''),
        positionsAvailable: formData.positionsAvailable ?? null,
        minAge: formData.minAge ?? null,
        maxAge: formData.maxAge ?? null,
        educationLevel: formData.educationLevel || '',
        permitBRequired: formData.permitBRequired,
        bafaRequired: formData.bafaRequired,
        experienceRequired: formData.experienceRequired || '',
        missionType: formData.missionType || '',
        availableDays: formData.availableDays.length > 0 ? formData.availableDays : null,
        recruiterContact: {
          email: formData.recruiterContact.email || 'no email',
          phone: formData.recruiterContact.phone || 'no phone',
        },
        showRecruiterContact: formData.showRecruiterContact,
      };

      // Remove undefined fields to avoid Firestore issues
      const cleanedJob = Object.fromEntries(
        Object.entries(updatedJob).filter(([_, value]) => value !== undefined)
      ) as Partial<Job>;

      const jobRef = doc(db, 'jobs', id as string);
      await updateDoc(jobRef, cleanedJob);
      showAlert(t.job_updated || 'Annonce mise à jour avec succès.', 'success');
      router.push('/recruiter/dashboard');
    } catch (err: any) {
      setErrors({ general: err.message || t.update_error || 'Erreur lors de la mise à jour de l’annonce.' });
      showAlert(err.message || t.update_error, 'error');
      console.error('Update job error:', err);
    } finally {
      setLoading(false);
    }
  };

  // Animation variants
  const containerVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5, staggerChildren: 0.1 } },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 10 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.3 } },
  };

  const days: WeekDay[] = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <FaSpinner className="animate-spin text-blue-600 text-3xl" />
      </div>
    );
  }

  return (
    <motion.div
      className="max-w-4xl mx-auto p-6 bg-white rounded-lg shadow-sm mt-8 border border-gray-200"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      <motion.h1 variants={itemVariants} className="text-2xl font-semibold text-gray-900 mb-6">
        Modifier l’annonce d’emploi ou de stage
      </motion.h1>

      <AnimatePresence>
        {errors.general && (
          <motion.p
            variants={itemVariants}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="text-red-600 mb-4 flex items-center gap-2"
          >
            <FaExclamationCircle /> {errors.general}
          </motion.p>
        )}
      </AnimatePresence>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* --- Titre * --- */}
        <motion.div variants={itemVariants}>
          <label className="block text-sm font-medium text-gray-700">
            Titre de l’annonce <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            name="title"
            value={formData.title}
            onChange={handleInputChange}
            className={`w-full border ${errors.title ? 'border-red-500' : 'border-gray-300'} rounded-md px-4 py-2 mt-1 text-sm focus:ring-2 focus:ring-blue-500`}
            placeholder="Ex: Stage Développeur React / CDI Data Analyst"
          />
          {errors.title && <p className="text-red-500 text-xs mt-1">{errors.title}</p>}
        </motion.div>

        {/* --- Description * --- */}
        <motion.div variants={itemVariants}>
          <label className="block text-sm font-medium text-gray-700">
            Description <span className="text-red-500">*</span>
          </label>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleInputChange}
            rows={6}
            className={`w-full border ${errors.description ? 'border-red-500' : 'border-gray-300'} rounded-md px-4 py-2 mt-1 text-sm focus:ring-2 focus:ring-blue-500`}
            placeholder="Décrivez le poste, missions, contexte..."
          />
          {errors.description && <p className="text-red-500 text-xs mt-1">{errors.description}</p>}
        </motion.div>

        {/* --- Type d’emploi * --- */}
        <motion.div variants={itemVariants}>
          <label className="block text-sm font-medium text-gray-700">
            Type d’emploi <span className="text-red-500">*</span>
          </label>
          <select
            name="jobType"
            value={formData.jobType}
            onChange={handleInputChange}
            className="w-full border border-gray-300 rounded-md px-4 py-2 mt-1 text-sm"
          >
            {Object.values(JobType).map((type) => (
              <option key={type} value={type}>
                {type === JobType.INTERNSHIP ? 'Stage' : type}
              </option>
            ))}
          </select>
        </motion.div>

        {/* --- Salaire --- */}
        <motion.div variants={itemVariants} className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Salaire minimum</label>
            <input
              type="number"
              name="salaryMin"
              value={formData.salaryMin ?? ''}
              onChange={handleInputChange}
              className={`w-full border ${errors.salaryMin ? 'border-red-500' : 'border-gray-300'} rounded-md px-4 py-2 mt-1 text-sm`}
              placeholder="Ex: 1000"
            />
            {errors.salaryMin && <p className="text-red-500 text-xs mt-1">{errors.salaryMin}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Salaire maximum</label>
            <input
              type="number"
              name="salaryMax"
              value={formData.salaryMax ?? ''}
              onChange={handleInputChange}
              className={`w-full border ${errors.salaryMax ? 'border-red-500' : 'border-gray-300'} rounded-md px-4 py-2 mt-1 text-sm`}
              placeholder="Ex: 2000"
            />
            {errors.salaryMax && <p className="text-red-500 text-xs mt-1">{errors.salaryMax}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Type de salaire</label>
            <select
              name="salaryType"
              value={formData.salaryType}
              onChange={handleInputChange}
              className="w-full border border-gray-300 rounded-md px-4 py-2 mt-1 text-sm"
            >
              {Object.values(SalaryType).map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </motion.div>

        {/* --- Localisation --- */}
        <motion.div variants={itemVariants} className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">
              Pays <span className="text-red-500">*</span>
            </label>
            <select
              name="country"
              value={formData.country}
              onChange={handleInputChange}
              className={`w-full border ${errors.country ? 'border-red-500' : 'border-gray-300'} rounded-md px-4 py-2 mt-1 text-sm`}
            >
              <option value="">Sélectionner un pays</option>
              {countries.map((country) => (
                <option key={country.id} value={country.name}>
                  {country.name}
                </option>
              ))}
            </select>
            {errors.country && <p className="text-red-500 text-xs mt-1">{errors.country}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">
              Ville <span className="text-red-500">*</span>
            </label>
            <select
              name="city"
              value={formData.city}
              onChange={handleInputChange}
              disabled={!formData.country}
              className={`w-full border ${errors.city ? 'border-red-500' : 'border-gray-300'} rounded-md px-4 py-2 mt-1 text-sm`}
            >
              <option value="">Sélectionner une ville</option>
              {availableCities.map((city) => (
                <option key={city.id} value={city.name}>
                  {city.name}
                </option>
              ))}
            </select>
            {errors.city && <p className="text-red-500 text-xs mt-1">{errors.city}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Quartier</label>
            <input
              type="text"
              name="neighborhood"
              value={formData.neighborhood}
              onChange={handleInputChange}
              className="w-full border border-gray-300 rounded-md px-4 py-2 mt-1 text-sm"
              placeholder="Ex: Centre-ville"
            />
          </div>
        </motion.div>

        {/* --- Télétravail --- */}
        <motion.div variants={itemVariants}>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={formData.isRemote}
              onChange={(e) => setFormData((prev) => ({ ...prev, isRemote: e.target.checked }))}
              className="h-4 w-4 text-blue-600 border-gray-300 rounded"
            />
            Télétravail possible
          </label>
        </motion.div>

        {/* --- Durée --- */}
        <motion.div variants={itemVariants}>
          <label className="block text-sm font-medium text-gray-700">Durée du contrat / stage</label>
          <input
            type="text"
            name="duration"
            value={formData.duration}
            onChange={handleInputChange}
            className={`w-full border ${errors.duration ? 'border-red-500' : 'border-gray-300'} rounded-md px-4 py-2 mt-1 text-sm`}
            placeholder="Ex: 6 mois"
          />
          {errors.duration && <p className="text-red-500 text-xs mt-1">{errors.duration}</p>}
        </motion.div>

        {/* --- Heures par semaine --- */}
        <motion.div variants={itemVariants}>
          <label className="block text-sm font-medium text-gray-700">Heures par semaine</label>
          <input
            type="number"
            name="hoursPerWeek"
            value={formData.hoursPerWeek ?? ''}
            onChange={handleInputChange}
            className={`w-full border ${errors.hoursPerWeek ? 'border-red-500' : 'border-gray-300'} rounded-md px-4 py-2 mt-1 text-sm`}
            placeholder="Ex: 35"
          />
          {errors.hoursPerWeek && <p className="text-red-500 text-xs mt-1">{errors.hoursPerWeek}</p>}
        </motion.div>

        {/* --- Date limite --- */}
        <motion.div variants={itemVariants}>
          <label className="block text-sm font-medium text-gray-700">Date limite de candidature</label>
          <input
            type="date"
            name="applicationDeadline"
            value={formData.applicationDeadline}
            onChange={handleInputChange}
            className={`w-full border ${errors.applicationDeadline ? 'border-red-500' : 'border-gray-300'} rounded-md px-4 py-2 mt-1 text-sm`}
          />
          {errors.applicationDeadline && <p className="text-red-500 text-xs mt-1">{errors.applicationDeadline}</p>}
        </motion.div>

        {/* --- Nombre de postes --- */}
        <motion.div variants={itemVariants}>
          <label className="block text-sm font-medium text-gray-700">Nombre de postes disponibles</label>
          <input
            type="number"
            name="positionsAvailable"
            value={formData.positionsAvailable ?? ''}
            onChange={handleInputChange}
            className={`w-full border ${errors.positionsAvailable ? 'border-red-500' : 'border-gray-300'} rounded-md px-4 py-2 mt-1 text-sm`}
            placeholder="Ex: 2"
          />
          {errors.positionsAvailable && <p className="text-red-500 text-xs mt-1">{errors.positionsAvailable}</p>}
        </motion.div>

        {/* --- Âge --- */}
        <motion.div variants={itemVariants} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Âge minimum</label>
            <input
              type="number"
              name="minAge"
              value={formData.minAge ?? ''}
              onChange={handleInputChange}
              className={`w-full border ${errors.minAge ? 'border-red-500' : 'border-gray-300'} rounded-md px-4 py-2 mt-1 text-sm`}
              placeholder="Ex: 18"
            />
            {errors.minAge && <p className="text-red-500 text-xs mt-1">{errors.minAge}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Âge maximum</label>
            <input
              type="number"
              name="maxAge"
              value={formData.maxAge ?? ''}
              onChange={handleInputChange}
              className={`w-full border ${errors.maxAge ? 'border-red-500' : 'border-gray-300'} rounded-md px-4 py-2 mt-1 text-sm`}
              placeholder="Ex: 30"
            />
            {errors.maxAge && <p className="text-red-500 text-xs mt-1">{errors.maxAge}</p>}
          </div>
        </motion.div>

        {/* --- Niveau d'études --- */}
        <motion.div variants={itemVariants}>
          <label className="block text-sm font-medium text-gray-700">Niveau d’études</label>
          <input
            type="text"
            name="educationLevel"
            value={formData.educationLevel}
            onChange={handleInputChange}
            className="w-full border border-gray-300 rounded-md px-4 py-2 mt-1 text-sm"
            placeholder="Ex: Bac+2"
          />
        </motion.div>

        {/* --- Exigences spécifiques --- */}
        <motion.div variants={itemVariants} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={formData.permitBRequired}
              onChange={(e) => setFormData((prev) => ({ ...prev, permitBRequired: e.target.checked }))}
              className="h-4 w-4 text-blue-600 border-gray-300 rounded"
            />
            Permis B requis
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={formData.bafaRequired}
              onChange={(e) => setFormData((prev) => ({ ...prev, bafaRequired: e.target.checked }))}
              className="h-4 w-4 text-blue-600 border-gray-300 rounded"
            />
            BAFA requis
          </label>
        </motion.div>

        {/* --- Expérience requise --- */}
        <motion.div variants={itemVariants}>
          <label className="block text-sm font-medium text-gray-700">Expérience requise</label>
          <input
            type="text"
            name="experienceRequired"
            value={formData.experienceRequired}
            onChange={handleInputChange}
            className="w-full border border-gray-300 rounded-md px-4 py-2 mt-1 text-sm"
            placeholder="Ex: 1 an d’expérience en vente"
          />
        </motion.div>

        {/* --- Type de mission --- */}
        <motion.div variants={itemVariants}>
          <label className="block text-sm font-medium text-gray-700">Type de mission</label>
          <input
            type="text"
            name="missionType"
            value={formData.missionType}
            onChange={handleInputChange}
            className="w-full border border-gray-300 rounded-md px-4 py-2 mt-1 text-sm"
            placeholder="Ex: Commerce, Animation"
          />
        </motion.div>

        {/* --- Jours disponibles --- */}
        <motion.div variants={itemVariants}>
          <label className="block text-sm font-medium text-gray-700">Jours disponibles</label>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-1">
            {days.map((day) => (
              <label key={day} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={formData.availableDays.includes(day)}
                  onChange={() => handleDayToggle(day)}
                  className="h-4 w-4 text-blue-600 border-gray-300 rounded"
                />
                {day}
              </label>
            ))}
          </div>
        </motion.div>

        {/* --- Contact recruteur --- */}
        <motion.div variants={itemVariants}>
          <label className="block text-sm font-medium text-gray-700">Contact du recruteur</label>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-1">
            <input
              type="email"
              name="email"
              value={formData.recruiterContact.email}
              onChange={(e) => handleContactChange('email', e.target.value)}
              className="w-full border border-gray-300 rounded-md px-4 py-2 text-sm"
              placeholder="Email du recruteur"
            />
            <input
              type="tel"
              name="phone"
              value={formData.recruiterContact.phone}
              onChange={(e) => handleContactChange('phone', e.target.value)}
              className="w-full border border-gray-300 rounded-md px-4 py-2 text-sm"
              placeholder="Téléphone du recruteur"
            />
          </div>
          <label className="flex items-center gap-2 mt-2">
            <input
              type="checkbox"
              checked={formData.showRecruiterContact}
              onChange={(e) => setFormData((prev) => ({ ...prev, showRecruiterContact: e.target.checked }))}
              className="h-4 w-4 text-blue-600 border-gray-300 rounded"
            />
            Afficher les coordonnées aux candidats
          </label>
        </motion.div>

        {/* --- Avantages --- */}
        <motion.div variants={itemVariants}>
          <label className="block text-sm font-medium text-gray-700">Avantages</label>
          {formData.employmentBenefits.map((benefit, index) => (
            <div key={index} className="flex items-center gap-2 mt-1">
              <input
                type="text"
                value={benefit}
                onChange={(e) => handleArrayChange('employmentBenefits', index, e.target.value)}
                className="w-full border border-gray-300 rounded-md px-4 py-2 text-sm"
                placeholder={`Avantage ${index + 1}`}
              />
              <button
                type="button"
                onClick={() => removeArrayItem('employmentBenefits', index)}
                className="text-red-500 hover:text-red-700"
              >
                <FaTrash />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => addArrayItem('employmentBenefits')}
            className="mt-2 text-blue-600 hover:text-blue-800 text-sm flex items-center gap-1"
          >
            <FaPlus /> Ajouter un avantage
          </button>
        </motion.div>

        {/* --- Responsabilités --- */}
        <motion.div variants={itemVariants}>
          <label className="block text-sm font-medium text-gray-700">Responsabilités</label>
          {formData.responsibilities.map((responsibility, index) => (
            <div key={index} className="flex items-center gap-2 mt-1">
              <input
                type="text"
                value={responsibility}
                onChange={(e) => handleArrayChange('responsibilities', index, e.target.value)}
                className="w-full border border-gray-300 rounded-md px-4 py-2 text-sm"
                placeholder={`Responsabilité ${index + 1}`}
              />
              <button
                type="button"
                onClick={() => removeArrayItem('responsibilities', index)}
                className="text-red-500 hover:text-red-700"
              >
                <FaTrash />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => addArrayItem('responsibilities')}
            className="mt-2 text-blue-600 hover:text-blue-800 text-sm flex items-center gap-1"
          >
            <FaPlus /> Ajouter une responsabilité
          </button>
        </motion.div>

        {/* --- Exigences --- */}
        <motion.div variants={itemVariants}>
          <label className="block text-sm font-medium text-gray-700">Exigences</label>
          {formData.requirements.map((requirement, index) => (
            <div key={index} className="flex items-center gap-2 mt-1">
              <input
                type="text"
                value={requirement}
                onChange={(e) => handleArrayChange('requirements', index, e.target.value)}
                className="w-full border border-gray-300 rounded-md px-4 py-2 text-sm"
                placeholder={`Exigence ${index + 1}`}
              />
              <button
                type="button"
                onClick={() => removeArrayItem('requirements', index)}
                className="text-red-500 hover:text-red-700"
              >
                <FaTrash />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => addArrayItem('requirements')}
            className="mt-2 text-blue-600 hover:text-blue-800 text-sm flex items-center gap-1"
          >
            <FaPlus /> Ajouter une exigence
          </button>
        </motion.div>

        {/* --- Compétences --- */}
        <motion.div variants={itemVariants}>
          <label className="block text-sm font-medium text-gray-700">Compétences</label>
          {formData.skills.map((skill, index) => (
            <div key={index} className="flex items-center gap-2 mt-1">
              <input
                type="text"
                value={skill}
                onChange={(e) => handleArrayChange('skills', index, e.target.value)}
                className="w-full border border-gray-300 rounded-md px-4 py-2 text-sm"
                placeholder={`Compétence ${index + 1}`}
              />
              <button
                type="button"
                onClick={() => removeArrayItem('skills', index)}
                className="text-red-500 hover:text-red-700"
              >
                <FaTrash />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => addArrayItem('skills')}
            className="mt-2 text-blue-600 hover:text-blue-800 text-sm flex items-center gap-1"
          >
            <FaPlus /> Ajouter une compétence
          </button>
        </motion.div>

        {/* --- Accordéon pour Tags et Mots-clés --- */}
        <motion.div variants={itemVariants} className="border border-gray-200 rounded-md">
          <button
            type="button"
            onClick={() => setAccordionOpen(!accordionOpen)}
            className="w-full flex justify-between items-center p-4 text-left text-sm font-medium text-gray-700"
          >
            Tags et mots-clés (optionnel)
            {accordionOpen ? <FaChevronUp /> : <FaChevronDown />}
          </button>
          <AnimatePresence>
            {accordionOpen && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="p-4 bg-gray-50"
              >
                {/* Tags */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700">Tags</label>
                  {formData.tags.map((tag, index) => (
                    <div key={index} className="flex items-center gap-2 mt-1">
                      <input
                        type="text"
                        value={tag}
                        onChange={(e) => handleArrayChange('tags', index, e.target.value)}
                        className="w-full border border-gray-300 rounded-md px-4 py-2 text-sm"
                        placeholder={`Tag ${index + 1}`}
                      />
                      <button
                        type="button"
                        onClick={() => removeArrayItem('tags', index)}
                        className="text-red-500 hover:text-red-700"
                      >
                        <FaTrash />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => addArrayItem('tags')}
                    className="mt-2 text-blue-600 hover:text-blue-800 text-sm flex items-center gap-1"
                  >
                    <FaPlus /> Ajouter un tag
                  </button>
                </div>
                {/* Mots-clés */}
                <div>
                  <label className="block text-sm font-medium text-gray-700">Mots-clés de recherche</label>
                  {formData.searchKeywords.map((keyword, index) => (
                    <div key={index} className="flex items-center gap-2 mt-1">
                      <input
                        type="text"
                        value={keyword}
                        onChange={(e) => handleArrayChange('searchKeywords', index, e.target.value)}
                        className="w-full border border-gray-300 rounded-md px-4 py-2 text-sm"
                        placeholder={`Mot-clé ${index + 1}`}
                      />
                      <button
                        type="button"
                        onClick={() => removeArrayItem('searchKeywords', index)}
                        className="text-red-500 hover:text-red-700"
                      >
                        <FaTrash />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => addArrayItem('searchKeywords')}
                    className="mt-2 text-blue-600 hover:text-blue-800 text-sm flex items-center gap-1"
                  >
                    <FaPlus /> Ajouter un mot-clé
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* --- Médias --- */}
        <motion.div variants={itemVariants}>
          <label className="block text-sm font-medium text-gray-700">Médias (logo, vidéo, PDF...)</label>
          <div className="relative border border-gray-300 rounded-md px-4 py-2 mt-1 bg-gray-50">
            <input
              type="file"
              multiple
              accept="image/*,video/*,application/pdf"
              onChange={handleMediaUpload}
              className="absolute inset-0 opacity-0 cursor-pointer"
            />
            <div className="flex items-center gap-2">
              <FaUpload className="text-blue-600" />
              <span className="text-sm text-gray-700">
                {uploadingMedia ? 'Téléchargement en cours...' : 'Importer des fichiers (max 5 Mo)'}
              </span>
            </div>
          </div>
          {errors.media && <p className="text-red-500 text-xs mt-1">{errors.media}</p>}
          <div className="mt-2 grid grid-cols-2 gap-2">
            {formData.media.map((media, index) => (
              <div key={index} className="relative">
                {media.type === 'image' && <img src={media.url} alt="Media" className="w-full h-24 object-cover rounded" />}
                {media.type === 'video' && <video src={media.url} className="w-full h-24 object-cover rounded" controls />}
                {media.type === 'document' && (
                  <a href={media.url} target="_blank" className="text-blue-600 underline text-sm">
                    Document {index + 1}
                  </a>
                )}
                <button
                  type="button"
                  onClick={() =>
                    setFormData((prev) => ({
                      ...prev,
                      media: prev.media.filter((_, i) => i !== index),
                    }))
                  }
                  className="absolute top-1 right-1 text-red-500 hover:text-red-700"
                >
                  <FaTrash />
                </button>
              </div>
            ))}
          </div>
        </motion.div>

        {/* --- Bouton submit --- */}
        <motion.div variants={itemVariants}>
          <button
            type="submit"
            disabled={loading || uploadingMedia}
            className={`w-full bg-blue-600 text-white px-4 py-3 rounded-md text-sm font-medium hover:bg-blue-700 flex items-center justify-center gap-2 ${
              loading || uploadingMedia ? 'opacity-50 cursor-not-allowed' : ''
            }`}
          >
            {loading ? (
              <>
                <FaSpinner className="animate-spin" /> Mise à jour en cours...
              </>
            ) : (
              'Mettre à jour l’annonce'
            )}
          </button>
        </motion.div>
      </form>
    </motion.div>
  );
}