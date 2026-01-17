'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaSpinner, FaUpload, FaPlus, FaTrash, FaExclamationCircle, FaChevronDown, FaChevronUp } from 'react-icons/fa';
import { db, storage } from '@/infrastructure/firebase/config';
import { collection, doc, setDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { Job, JobType, JobStatus, SalaryType, JobVisibility, Media, WeekDay } from '@/domain/entities/Job';
import { translations } from './translation';
import { useAlert } from '@/presentation/components/AlertProvider';
import 'react-phone-input-2/lib/style.css'
import { Country, City } from "country-state-city";

const t = translations.fr;

export default function CreateJobPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const { showAlert } = useAlert();
  const userId = (session?.user as any)?.id;
  // État du formulaire
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    responsibilities: [''],
    requirements: [''],
    skills: [''],
    jobType: JobType.FULL_TIME,
    salaryMin:  null,
    salaryMax:  null,
    salaryType: SalaryType.MONTHLY,
    country: '',
    city: '',
    neighborhood: '',
    duration: '',
    hoursPerWeek:  null,
    applicationDeadline: '',
    visibility: JobVisibility.PUBLIC,
    isRemote: false,
    employmentBenefits: [''],
    tags: [''] as string[],
    searchKeywords: [''] as string[],
    positionsAvailable:  null,
    minAge:  null,
    maxAge:  null,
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
  const [loading, setLoading] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [availableCities, setAvailableCities] = useState<Option[]>([]);
  const [accordionOpen, setAccordionOpen] = useState(false);
  const [countries,setCountries]=useState<Option[]>([])
  // Mettre à jour les villes disponibles
  useEffect(()=>{
    const fetchCountries = async () => {
    try {
      const allCountries = Country.getAllCountries().map((c) => ({
        id: c.isoCode,
        name: c.name,
      }));
      setCountries(allCountries);
    } catch (err) {
      console.error('[PersonalInfoForm] Erreur lors du chargement des pays:', err);
      showAlert('Erreur lors du chargement des pays.', 'error');
    }
  };
  fetchCountries();
  },[])
  useEffect(() => {
  const fetchCities = async () => {
    if (!formData.country) {
      setAvailableCities([]);
      return;
    }

    try {
      const selectedCountry = countries?.find((c) => c.name === formData.country);
      if (selectedCountry) {
        const citiesList = City?.getCitiesOfCountry(selectedCountry.id)?.map((c) => ({
          id: c.name,
          name: c.name,
        }));
        setAvailableCities(citiesList as Option[]);
      } else {
        setAvailableCities([]);
      }
    } catch (err) {
      console.error('[PersonalInfoForm] Erreur lors du chargement des villes:', err);
      showAlert('Erreur lors du chargement des villes.', 'error');
    }
  };

  fetchCities();
}, [formData.country, countries, showAlert]);



  // Validation du formulaire
  const validateForm = () => {
    const newErrors: { [key: string]: string } = {};

    if (!formData.title.trim()) newErrors.title = t.job_title_required || 'Le titre est requis.';
    if (!formData.description.trim()) newErrors.description = t.job_description_required || 'La description est requise.';
    if (formData.salaryMin && formData.salaryMin <= 0)
      newErrors.salaryMin = t.job_salary_min_positive || 'Le salaire minimum doit être positif.';
    if (formData.salaryMax && formData.salaryMax <= 0)
      newErrors.salaryMax = t.job_salary_max_positive || 'Le salaire maximum doit être positif.';
    if (formData.salaryMin && formData.salaryMax && formData.salaryMin > formData.salaryMax)
      newErrors.salaryMax = t.job_salary_max_greater || 'Le salaire maximum doit être supérieur au minimum.';
    if (formData.applicationDeadline && new Date(formData.applicationDeadline) < new Date())
      newErrors.applicationDeadline = t.job_deadline_future || 'La date limite doit être dans le futur.';
    if (!formData.isRemote && !formData.country)
      newErrors.country = t.job_country_required || 'Le pays est requis sauf pour le télétravail.';
    if (!formData.isRemote && formData.country && !formData.city)
      newErrors.city = t.job_city_required || 'La ville est requise si un pays est sélectionné.';
    if (formData.duration && !/^\d+\s*(mois|ans|semaines|jours)$/i.test(formData.duration))
      newErrors.duration = t.job_duration_format || 'Durée au format "nombre unité" (ex: "3 mois").';
    if (formData.hoursPerWeek && formData.hoursPerWeek <= 0)
      newErrors.hoursPerWeek = t.job_hours_positive || 'Le nombre d’heures par semaine doit être positif.';
    if (formData.positionsAvailable && formData.positionsAvailable <= 0)
      newErrors.positionsAvailable = t.job_positions_positive || 'Le nombre de postes doit être positif.';
    if (formData.minAge && formData.minAge < 16)
      newErrors.minAge = t.job_min_age || 'L’âge minimum doit être d’au moins 16 ans.';
    if (formData.maxAge && formData.maxAge > 100)
      newErrors.maxAge = t.job_max_age || 'L’âge maximum doit être inférieur à 100 ans.';
    if (formData.minAge && formData.maxAge && formData.minAge > formData.maxAge)
      newErrors.maxAge = t.job_age_range || 'L’âge maximum doit être supérieur à l’âge minimum.';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Gestion des inputs
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: name.includes('Age') || name === 'hoursPerWeek' || name === 'positionsAvailable' ? (value ? parseInt(value) : null) : value }));
    setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  // Gestion des champs array
  const handleArrayChange = (field: keyof typeof formData, index: number, value: string) => {
    setFormData((prev) => {
      const newArray = [...(prev[field] as string[])];
      newArray[index] = value;
      return { ...prev, [field]: newArray };
    });
  };

  const addArrayItem = (field: keyof typeof formData) => {
    setFormData((prev) => ({
      ...prev,
      [field]: [...(prev[field] as string[]), ''],
    }));
  };

  const removeArrayItem = (field: keyof typeof formData, index: number) => {
    setFormData((prev) => ({
      ...prev,
      [field]: (prev[field] as string[]).filter((_, i) => i !== index),
    }));
  };

  // Gestion des jours disponibles
  const handleDayToggle = (day: WeekDay) => {
    setFormData((prev) => ({
      ...prev,
      availableDays: prev.availableDays.includes(day)
        ? prev.availableDays.filter((d) => d !== day)
        : [...prev.availableDays, day],
    }));
  };

  // Gestion des contacts recruteur
  const handleContactChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      recruiterContact: { ...prev.recruiterContact, [name]: value },
    }));
  };

  // Upload fichiers
  const handleMediaUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploadingMedia(true);
    try {
      const uploadedMedia: Media[] = [];
      for (const file of Array.from(files)) {
        if (file.size > 5 * 1024 * 1024) {
          setErrors((prev) => ({ ...prev, media: t.job_media_size || 'Fichiers max 5 Mo.' }));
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
      showAlert(t.job_media_uploaded || 'Médias téléchargés avec succès.', 'success');
    } catch (err: any) {
      setErrors((prev) => ({ ...prev, media: t.job_media_error || 'Erreur lors de l’upload.' }));
      console.error(err);
    } finally {
      setUploadingMedia(false);
    }
  };

  // Soumission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) {
      setErrors({ general: t.unauthorized || 'Connectez-vous pour créer une annonce.' });
      showAlert(t.unauthorized, 'error');
      return;
    }
    if (!validateForm()) {
      showAlert(t.job_form_invalid || 'Veuillez corriger les erreurs dans le formulaire.', 'error');
      return;
    }

    setLoading(true);
    setErrors({});

    try {
      const newJob: Job = {
        applications: [],
        id: '',
        title: formData.title,
        description: formData.description,
        responsibilities: formData.responsibilities.filter((r) => r.trim() !== ''),
        requirements: formData.requirements.filter((r) => r.trim() !== ''),
        skills: formData.skills.filter((s) => s.trim() !== ''),
        jobType: formData.jobType,
        status: JobStatus.DRAFT,
        salary: null, // Déprécié, utiliser salaryMin/salaryMax
        salaryType: formData.salaryType,
        location: {
          city: formData.city || '',
          country: formData.country || '',
          neighborhood: formData.neighborhood || '',
          remote: formData.isRemote,
        },
        duration: formData.duration.trim() || '',
        hoursPerWeek: formData.hoursPerWeek || 0,
        applicationDeadline: formData.applicationDeadline ? new Date(formData.applicationDeadline) : null,
        recruiterId: userId,
        createdAt: new Date(),
        updatedAt: new Date(),
        postedAt: new Date(),
        visibility: formData.visibility,
        tags: formData.tags.filter((t) => t.trim() !== ''),
        searchKeywords: formData.searchKeywords.filter((k) => k.trim() !== ''),
        media: formData.media,
        employmentBenefits: formData.employmentBenefits.filter((b) => b.trim() !== ''),
        positionsAvailable: formData.positionsAvailable ,
        minAge: formData.minAge ,
        maxAge: formData.maxAge ,
        educationLevel: formData.educationLevel ,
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
        isSponsored: false,
        featured: false,
        isFlagged: false,
        socialMetrics: { likes: 0, comments: 0, shares: 0, bookmarks: 0 },
        adminNotes: '',
        actionsLog: [],
      };

      const docRef = doc(collection(db, 'jobs'));
      await setDoc(docRef, { ...newJob, id: docRef.id, salaryMin: formData.salaryMin || null, salaryMax: formData.salaryMax || null });
      showAlert(t.job_created || 'Annonce créée avec succès.', 'success');
      router.push('/recruiter/dashboard');
    } catch (err: any) {
      setErrors({ general: err.message || t.job_create_error || 'Erreur lors de la création.' });
      showAlert(err.message || t.job_create_error, 'error');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const containerVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5, staggerChildren: 0.1 } },
  };
  const itemVariants = {
    hidden: { opacity: 0, y: 10 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.3 } },
  };

  const days: WeekDay[] = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  return (
    <motion.div
      className="max-w-4xl mx-auto p-6 bg-white rounded-lg shadow-sm mt-8 border border-gray-200"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      <motion.h1 variants={itemVariants} className="text-2xl font-semibold text-gray-900 mb-6">
        Créer une annonce d’emploi ou de stage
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

      {status === 'loading' && (
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          className="w-6 h-6 border-4 border-blue-600 border-t-transparent rounded-full mx-auto mb-4"
        />
      )}

      {status !== 'loading' && !userId && (
        <motion.p variants={itemVariants} className="text-red-600 mb-4 flex items-center gap-2">
          <FaExclamationCircle /> {t.unauthorized || 'Veuillez vous connecter pour créer une annonce.'}
        </motion.p>
      )}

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

        {/* --- Type + Visibilité --- */}
        <motion.div variants={itemVariants} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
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
          </div>
          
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

        {/* --- Localisation * --- */}
        <motion.div variants={itemVariants} className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">
              Pays <span className="text-red-500">{formData.isRemote ? '' : '*'}</span>
            </label>
            <select
              name="country"
              value={formData.country}
              onChange={handleInputChange}
              disabled={formData.isRemote}
              className={`w-full border ${errors.country ? 'border-red-500' : 'border-gray-300'} rounded-md px-4 py-2 mt-1 text-sm`}
            >
              <option value="">Sélectionner un pays</option>
              {countries?.map((country) => (
                <option key={country.id} value={country.name}>
                  {country.name}
                </option>
              ))}
            </select>
            {errors.country && <p className="text-red-500 text-xs mt-1">{errors.country}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">
              Ville <span className="text-red-500">{formData.isRemote ? '' : '*'}</span>
            </label>
            <select
              name="city"
              value={formData.city}
              onChange={handleInputChange}
              disabled={!formData.country || formData.isRemote}
              className={`w-full border ${errors.city ? 'border-red-500' : 'border-gray-300'} rounded-md px-4 py-2 mt-1 text-sm`}
            >
              <option value="">Sélectionner une ville</option>
              {availableCities.map((city) => (
                <option key={city.id} value={city.id}>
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
              placeholder="Optionnel"
            />
          </div>
        </motion.div>

        {/* --- Télétravail --- */}
        <motion.div variants={itemVariants}>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              name="isRemote"
              checked={formData.isRemote}
              onChange={(e) => setFormData((prev) => ({ ...prev, isRemote: e.target.checked, country: e.target.checked ? '' : prev.country, city: e.target.checked ? '' : prev.city }))}
              className="h-4 w-4 text-blue-600 border-gray-300 rounded"
            />
            <span className="text-sm text-gray-700">Télétravail possible</span>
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
              name="permitBRequired"
              checked={formData.permitBRequired}
              onChange={(e) => setFormData((prev) => ({ ...prev, permitBRequired: e.target.checked }))}
              className="h-4 w-4 text-blue-600 border-gray-300 rounded"
            />
            <span className="text-sm text-gray-700">Permis B requis</span>
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              name="bafaRequired"
              checked={formData.bafaRequired}
              onChange={(e) => setFormData((prev) => ({ ...prev, bafaRequired: e.target.checked }))}
              className="h-4 w-4 text-blue-600 border-gray-300 rounded"
            />
            <span className="text-sm text-gray-700">BAFA requis</span>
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
                <span className="text-sm text-gray-700">{day}</span>
              </label>
            ))}
          </div>
        </motion.div>

        {/* --- Contact recruteur --- */}
        <motion.div variants={itemVariants}>
          <label className="block text-sm font-medium text-gray-700">Contact du recruteur</label>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <input
                type="email"
                name="email"
                value={formData.recruiterContact.email}
                onChange={handleContactChange}
                className="w-full border border-gray-300 rounded-md px-4 py-2 mt-1 text-sm"
                placeholder="Email du recruteur"
              />
            </div>
            <div>
              <input
                type="tel"
                name="phone"
                value={formData.recruiterContact.phone}
                onChange={handleContactChange}
                className="w-full border border-gray-300 rounded-md px-4 py-2 mt-1 text-sm"
                placeholder="Téléphone du recruteur"
              />
            </div>
          </div>
          <label className="flex items-center gap-2 mt-2">
            <input
              type="checkbox"
              name="showRecruiterContact"
              checked={formData.showRecruiterContact}
              onChange={(e) => setFormData((prev) => ({ ...prev, showRecruiterContact: e.target.checked }))}
              className="h-4 w-4 text-blue-600 border-gray-300 rounded"
            />
            <span className="text-sm text-gray-700">Afficher les coordonnées aux candidats</span>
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
            <span>Tags et mots-clés (optionnel)</span>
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
              disabled={uploadingMedia}
              className="absolute inset-0 opacity-0 cursor-pointer"
            />
            <div className="flex items-center gap-2">
              <FaUpload className="text-blue-600" />
              <span className="text-sm text-gray-700">
                {uploadingMedia ? (
                  <>
                    <FaSpinner className="animate-spin inline mr-2" /> Téléchargement...
                  </>
                ) : (
                  'Importer des fichiers (max 5 Mo)'
                )}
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
            disabled={loading || uploadingMedia || status !== 'authenticated'}
            className={`w-full bg-blue-600 text-white px-4 py-3 rounded-md text-sm font-medium hover:bg-blue-700 flex items-center justify-center gap-2 ${
              loading || uploadingMedia || status !== 'authenticated' ? 'opacity-50 cursor-not-allowed' : ''
            }`}
          >
            {loading ? (
              <>
                <FaSpinner className="animate-spin" /> Création en cours...
              </>
            ) : (
              'Créer l’annonce'
            )}
          </button>
        </motion.div>
      </form>
    </motion.div>
  );
}