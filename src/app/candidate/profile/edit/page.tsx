'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { auth, db, storage } from '@/infrastructure/firebase/config';
import { doc, getDoc, collection, addDoc, updateDoc, deleteDoc, getDocs } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { FaUser, FaTags, FaLanguage, FaLinkedin, FaSave, FaTimes, FaCheckCircle, FaExclamationCircle, FaGraduationCap, FaBriefcase, FaTrash } from 'react-icons/fa';
import { User, CandidateType, Gender, Education, Experience, EducationLevel } from '@/domain/entities/User';
import {
  updatePersonalInfo,
  updateInterests,
  updateLanguages,
  updateSocialLinks,
  updateCandidateInfo,
} from '@/infrastructure/firebase/userService';
import dynamic from 'next/dynamic';
import 'react-phone-input-2/lib/style.css';
import { Country, State, City } from 'country-state-city';

// Liste externe des pays avec leurs regex pour les numéros de téléphone
const countryPhonePatterns: { [key: string]: { pattern: RegExp; example: string } } = {
  France: { pattern: /^(?:(?:\+|00)33|0)\s*[1-9](?:[\s.-]*\d{2}){4}$/, example: '+33 6 12 34 56 78' },
  USA: { pattern: /^\+1\s*\d{3}-\d{3}-\d{4}$/, example: '+1 123-456-7890' },
  UK: { pattern: /^\+44\s*7\d{3}\s*\d{6}$/, example: '+44 7123 456789' },
  Germany: { pattern: /^\+49\s*1\d{2}\s*\d{7,8}$/, example: '+49 123 4567890' },
  Spain: { pattern: /^\+34\s*6\d{2}\s*\d{6}$/, example: '+34 612 345678' },
};

// Options prédéfinies pour la disponibilité
const availabilityOptions = ['Temps plein', 'Temps partiel', 'Stage', 'Job d’été', 'Bénévolat'];

// Compétences prédéfinies adaptées aux étudiants
const predefinedSkills = ['Service client', 'Vente', 'Tutorat', 'Animation', 'Informatique', 'Communication'];

const ReactPhoneInput = dynamic(() => import('react-phone-input-2'), { ssr: false });

export default function EditProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [isPhoneValid, setIsPhoneValid] = useState<boolean | null>(null);
  const [personalInfo, setPersonalInfo] = useState({
    firstName: '',
    lastName: '',
    city: '',
    neighborhood: '',
    phone: '',
    nationality: '',
    bio: '',
    gender: '' as Gender | '',
  });
  const [interests, setInterests] = useState<string[]>([]);
  const [newInterest, setNewInterest] = useState('');
  const [languages, setLanguages] = useState<string[]>([]);
  const [newLanguage, setNewLanguage] = useState('');
  const [socialLinks, setSocialLinks] = useState<Partial<User['socialLinks']>>({});
  const [candidateInfo, setCandidateInfo] = useState({
    candidateType: undefined as CandidateType | undefined,
    availability: '',
    skills: [] as string[],
  });
  const [newSkill, setNewSkill] = useState('');
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [educations, setEducations] = useState<Education[]>([]);
  const [newEducation, setNewEducation] = useState({
    level: '' as EducationLevel,
    degree: '',
    institution: '',
    fieldOfStudy: '',
    startDate: '',
    endDate: '',
    grade: '',
  });
  const [experiences, setExperiences] = useState<Experience[]>([]);
  const [newExperience, setNewExperience] = useState({
    title: '',
    company: '',
    startDate: '',
    endDate: '',
    description: '',
    location: '',
    achievements: [] as string[],
  });
  const [newAchievement, setNewAchievement] = useState('');
  const [isSubmitting, setIsSubmitting] = useState({
    personalInfo: false,
    interests: false,
    languages: false,
    socialLinks: false,
    candidateInfo: false,
    cv: false,
    education: false,
    experience: false,
  });
  const [countries, setCountries] = useState<any[]>([]);
  const [states, setStates] = useState<any[]>([]);
  const [cities, setCities] = useState<any[]>([]);
  const [selectedCountry, setSelectedCountry] = useState<any>(null);
  const [selectedState, setSelectedState] = useState<any>(null);

  const predefinedInterests = ['Technologie', 'Éducation', 'Sport', 'Arts', 'Bénévolat'];
  const predefinedLanguages = ['Français', 'Anglais', 'Espagnol', 'Allemand', 'Italien'];

  useEffect(() => {
    const countryData = Country.getAllCountries();
    setCountries(countryData);
  }, []);

  useEffect(() => {
    if (selectedCountry) {
      const stateData = State.getStatesOfCountry(selectedCountry.isoCode);
      setStates(stateData);
      setSelectedState(null);
      setCities([]);
    }
  }, [selectedCountry]);

  useEffect(() => {
    if (selectedState) {
      const cityData = City.getCitiesOfState(selectedCountry.isoCode, selectedState.isoCode);
      setCities(cityData);
    }
  }, [selectedState, selectedCountry]);

  useEffect(() => {
    const fetchProfile = async () => {
      setLoading(true);
      try {
        if (!auth.currentUser) {
          router.push('/auth/login?redirect=/profile/edit');
          return;
        }

        const userId = auth.currentUser.uid;
        console.log('[EditProfile] Récupération du profil pour UID:', userId);
        const userDoc = await getDoc(doc(db, 'users', userId));
        if (!userDoc.exists()) {
          throw new Error('Profil utilisateur non trouvé');
        }

        // Charger les sous-collections education et experience
        const educationSnapshot = await getDocs(collection(db, 'users', userId, 'educations'));
        const educations: Education[] = educationSnapshot.docs.map(doc => ({
          id: doc.id,
          level: doc.data().level as EducationLevel,
          degree: doc.data().degree,
          institution: doc.data().institution,
          fieldOfStudy: doc.data().fieldOfStudy,
          startDate: doc.data().startDate ? doc.data().startDate : new Date,
          endDate: doc.data().endDate ? new Date(doc.data().endDate) : new Date,
          grade: doc.data().grade,
        }));

        const experienceSnapshot = await getDocs(collection(db, 'users', userId, 'experience'));
        const experiences: Experience[] = experienceSnapshot.docs.map(doc => ({
          id: doc.id,
          title: doc.data().title,
          company: doc.data().company,
          startDate: doc.data().startDate.seconds * 1000 as unknown as Date ,
          endDate: doc.data().endDate.seconds * 1000 as unknown as Date,
          description: doc.data().description,
          location: doc.data().location,
          achievements: doc.data().achievements || [],
        }));
        const userData = userDoc.data() as User;
        const defaultUser: User = {
          id: userId,
          firstName: userData.firstName ?? '',
          lastName: userData.lastName ?? '',
          email: userData.email ?? auth.currentUser.email ?? '',
          role: userData.role ?? 'candidate',
          verified: userData.verified ?? false,
          bio: userData.bio ?? '',
          city: userData.city ?? '',
          neighborhood: userData.neighborhood ?? '',
          phone: userData.phone ?? '',
          nationality: userData.nationality ?? '',
          gender: userData.gender ?? undefined,
          profilePictureUrl: userData.profilePictureUrl ?? '',
          candidateType: userData.candidateType,
          availability: userData.availability ?? '',
          skills: userData.skills ?? [],
          cvUrl: userData.cvUrl ?? '',
          companyId: userData.companyId ?? '',
          isCompany: userData.isCompany ?? false,
          adminLevel: userData.adminLevel ?? undefined,
          interests: userData.interests ?? [],
          languages: userData.languages ?? [],
          website: userData.website ?? '',
          socialLinks: userData.socialLinks ?? {},
          createdAt: userData.createdAt ? new Date(userData.createdAt) : new Date(),
          updatedAt: userData.updatedAt ? new Date(userData.updatedAt) : new Date(),
          isActive: userData.isActive ?? false,
          coverPhotoUrl: userData.coverPhotoUrl ?? '',
          education: educations,
          experience: experiences,
        };

        setUser(defaultUser);
        setPersonalInfo({
          firstName: defaultUser.firstName as string,
          lastName: defaultUser.lastName as string,
          city: defaultUser.city as string,
          neighborhood: defaultUser.neighborhood as string,
          phone: defaultUser.phone as string,
          nationality: defaultUser.nationality as string,
          bio: defaultUser.bio as string,
          gender: defaultUser.gender as Gender,
        });
        setInterests(defaultUser.interests as string[]);
        setLanguages(defaultUser.languages as string[]);
        setSocialLinks(defaultUser.socialLinks);
        setCandidateInfo({
          candidateType: defaultUser.candidateType,
          availability: defaultUser.availability as string,
          skills: defaultUser.skills as string[],
        });
        setEducations(educations);
        setExperiences(experiences);
      } catch (err: any) {
        console.error('[EditProfile] Erreur lors du chargement:', err);
        setError(err.message || 'Erreur lors du chargement du profil');
      } finally {
        setLoading(false);
        console.log('[EditProfile] Chargement terminé');
      }
    };

    fetchProfile();
  }, [router]);

  // Validation en temps réel du numéro de téléphone
  useEffect(() => {
    if (personalInfo.phone && personalInfo.nationality && countryPhonePatterns[personalInfo.nationality]) {
      const { pattern } = countryPhonePatterns[personalInfo.nationality];
      setIsPhoneValid(pattern.test(personalInfo.phone));
      setPhoneError(pattern.test(personalInfo.phone) ? null : `Le numéro doit correspondre au format (${countryPhonePatterns[personalInfo.nationality].example})`);
    } else {
      setIsPhoneValid(null);
      setPhoneError(null);
    }
  }, [personalInfo.phone, personalInfo.nationality]);

  // Validation du numéro de téléphone avant soumission
  const validatePhoneNumber = (phone: string, nationality: string) => {
    if (!nationality || !countryPhonePatterns[nationality]) {
      return true;
    }
    const { pattern } = countryPhonePatterns[nationality];
    return pattern.test(phone);
  };

  const handlePersonalInfoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;

    if (personalInfo.phone && !validatePhoneNumber(personalInfo.phone, personalInfo.nationality)) {
      setPhoneError(`Le numéro de téléphone doit correspondre au format du pays sélectionné (${countryPhonePatterns[personalInfo.nationality]?.example})`);
      return;
    }

    setIsSubmitting({ ...isSubmitting, personalInfo: true });
    setPhoneError(null);
    try {
      await updatePersonalInfo(auth.currentUser.uid, {
        ...personalInfo,
        gender: personalInfo.gender || undefined,
        nationality: personalInfo.nationality || undefined,
      });
      alert('Informations personnelles mises à jour avec succès');
    } catch (err: any) {
      console.error('[EditProfile] Erreur mise à jour infos personnelles:', err);
      alert('Échec de la mise à jour des informations personnelles');
    } finally {
      setIsSubmitting({ ...isSubmitting, personalInfo: false });
    }
  };

  const handleInterestsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;
    setIsSubmitting({ ...isSubmitting, interests: true });
    try {
      const updatedInterests = newInterest ? [...interests, newInterest] : interests;
      await updateInterests(auth.currentUser.uid, updatedInterests);
      setInterests(updatedInterests);
      setNewInterest('');
      alert('Centres d’intérêt mis à jour avec succès');
    } catch (err: any) {
      console.error('[EditProfile] Erreur mise à jour intérêts:', err);
      alert('Échec de la mise à jour des centres d’intérêt');
    } finally {
      setIsSubmitting({ ...isSubmitting, interests: false });
    }
  };

  const handleLanguagesSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;
    setIsSubmitting({ ...isSubmitting, languages: true });
    try {
      const updatedLanguages = newLanguage ? [...languages, newLanguage] : languages;
      await updateLanguages(auth.currentUser.uid, updatedLanguages);
      setLanguages(updatedLanguages);
      setNewLanguage('');
      alert('Langues mises à jour avec succès');
    } catch (err: any) {
      console.error('[EditProfile] Erreur mise à jour langues:', err);
      alert('Échec de la mise à jour des langues');
    } finally {
      setIsSubmitting({ ...isSubmitting, languages: false });
    }
  };

  const handleSocialLinksSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;
    setIsSubmitting({ ...isSubmitting, socialLinks: true });
    try {
      await updateSocialLinks(auth.currentUser.uid, socialLinks);
      alert('Réseaux sociaux mis à jour avec succès');
    } catch (err: any) {
      console.error('[EditProfile] Erreur mise à jour réseaux sociaux:', err);
      alert('Échec de la mise à jour des réseaux sociaux');
    } finally {
      setIsSubmitting({ ...isSubmitting, socialLinks: false });
    }
  };

  const handleCandidateInfoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;
    setIsSubmitting({ ...isSubmitting, candidateInfo: true });
    try {
      const updatedSkills = newSkill ? [...candidateInfo.skills, newSkill] : candidateInfo.skills;
      await updateCandidateInfo(auth.currentUser.uid, {
        ...candidateInfo,
        skills: updatedSkills,
      });
      setCandidateInfo({ ...candidateInfo, skills: updatedSkills });
      setNewSkill('');
      alert('Informations du candidat mises à jour avec succès');
    } catch (err: any) {
      console.error('[EditProfile] Erreur mise à jour infos candidat:', err);
      alert('Échec de la mise à jour des informations du candidat');
    } finally {
      setIsSubmitting({ ...isSubmitting, candidateInfo: false });
    }
  };

  const handleCVUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser || !cvFile) return;
    setIsSubmitting({ ...isSubmitting, cv: true });
    try {
      const storageRef = ref(storage, `users/${auth.currentUser.uid}/cv/${cvFile.name}`);
      await uploadBytes(storageRef, cvFile);
      const downloadURL = await getDownloadURL(storageRef);
      await updateDoc(doc(db, 'users', auth.currentUser.uid), { cvUrl: downloadURL });
      setUser((prev) => (prev ? { ...prev, cvUrl: downloadURL } : null));
      alert('CV uploadé avec succès');
    } catch (err: any) {
      console.error('[EditProfile] Erreur upload CV:', err);
      alert('Échec de l’upload du CV');
    } finally {
      setIsSubmitting({ ...isSubmitting, cv: false });
      setCvFile(null);
    }
  };

  const handleEducationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;
    setIsSubmitting({ ...isSubmitting, education: true });
    try {
      const educationData = {
        ...newEducation,
        level: newEducation.level as EducationLevel,
        startDate: newEducation.startDate ? new Date(newEducation.startDate) : new Date(Date.now()),
        endDate: newEducation.endDate ? new Date(newEducation.endDate) : new Date(Date.now()),
      };
      const docRef = await addDoc(collection(db, 'users', auth.currentUser.uid, 'educations'), educationData);
      const newEdu: Education = { id: docRef.id, ...educationData };
      setEducations([...educations, newEdu]);
      setNewEducation({
        level: '' as EducationLevel,
        degree: '',
        institution: '',
        fieldOfStudy: '',
        startDate: '',
        endDate: '',
        grade: '',
      });
      alert('Formation ajoutée avec succès');
    } catch (err: any) {
      console.error('[EditProfile] Erreur ajout formation:', err);
      alert('Échec de l’ajout de la formation');
    } finally {
      setIsSubmitting({ ...isSubmitting, education: false });
    }
  };

  const handleEducationDelete = async (educationId: string) => {
    if (!auth.currentUser) return;
    try {
      await deleteDoc(doc(db, 'users', auth.currentUser.uid, 'educations', educationId));
      setEducations(educations.filter((edu) => edu.id !== educationId));
      alert('Formation supprimée avec succès');
    } catch (err: any) {
      console.error('[EditProfile] Erreur suppression formation:', err);
      alert('Échec de la suppression de la formation');
    }
  };

  const handleExperienceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;
    setIsSubmitting({ ...isSubmitting, experience: true });
    try {
      const experienceData = {
        ...newExperience,
        startDate: newExperience.startDate ? new Date(newExperience.startDate) : new Date(),
        endDate: newExperience.endDate ? new Date(newExperience.endDate) : undefined,
        achievements: newAchievement ? [...newExperience.achievements, newAchievement] : newExperience.achievements,
      };
      const docRef = await addDoc(collection(db, 'users', auth.currentUser.uid, 'experience'), experienceData);
      const newExp: Experience = { id: docRef.id, ...experienceData };
      setExperiences([...experiences, newExp]);
      setNewExperience({
        title: '',
        company: '',
        startDate: '',
        endDate: '',
        description: '',
        location: '',
        achievements: [],
      });
      setNewAchievement('');
      alert('Expérience ajoutée avec succès');
    } catch (err: any) {
      console.error('[EditProfile] Erreur ajout expérience:', err);
      alert('Échec de l’ajout de l’expérience');
    } finally {
      setIsSubmitting({ ...isSubmitting, experience: false });
    }
  };

  const handleExperienceDelete = async (experienceId: string) => {
    if (!auth.currentUser) return;
    try {
      await deleteDoc(doc(db, 'users', auth.currentUser.uid, 'experience', experienceId));
      setExperiences(experiences.filter((exp) => exp.id !== experienceId));
      alert('Expérience supprimée avec succès');
    } catch (err: any) {
      console.error('[EditProfile] Erreur suppression expérience:', err);
      alert('Échec de la suppression de l’expérience');
    }
  };

  const addInterest = (interest: string) => {
    if (!interests.includes(interest)) {
      setInterests([...interests, interest]);
    }
  };

  const removeInterest = (interest: string) => {
    setInterests(interests.filter((item) => item !== interest));
  };

  const addLanguage = (language: string) => {
    if (!languages.includes(language)) {
      setLanguages([...languages, language]);
    }
  };

  const removeLanguage = (language: string) => {
    setLanguages(languages.filter((item) => item !== language));
  };

  const addSkill = (skill: string) => {
    if (!candidateInfo.skills.includes(skill)) {
      setCandidateInfo({ ...candidateInfo, skills: [...candidateInfo.skills, skill] });
    }
  };

  const removeSkill = (skill: string) => {
    setCandidateInfo({ ...candidateInfo, skills: candidateInfo.skills.filter((item) => item !== skill) });
  };

  const addAchievement = () => {
    if (newAchievement && !newExperience.achievements.includes(newAchievement)) {
      setNewExperience({ ...newExperience, achievements: [...newExperience.achievements, newAchievement] });
      setNewAchievement('');
    }
  };

  const removeAchievement = (achievement: string) => {
    setNewExperience({ ...newExperience, achievements: newExperience.achievements.filter((item) => item !== achievement) });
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

  if (error || !user) {
    return (
      <section className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-white rounded-md shadow-lg p-6 max-w-md w-full mx-4 text-center">
          <p className="text-red-500 mb-4">{error || 'Erreur inconnue'}</p>
          <a
            href="/auth/login"
            className="inline-block px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            Retour à la connexion
          </a>
        </div>
      </section>
    );
  }

  return (
    <section className="min-h-screen w-full bg-gray-100 py-0">
      <div className="max-w-4xl mx-auto px-1">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="bg-white rounded-md shadow-lg p-4"
        >
          <h1 className="text-2xl font-bold text-gray-800 mb-6">Modifier le profil</h1>

          {/* Informations personnelles */}
          <div className="mb-8">
            <h2 className="text-lg font-semibold text-indigo-600 flex items-center gap-2 mb-4">
              <FaUser /> Informations personnelles
            </h2>
            <form onSubmit={handlePersonalInfoSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Prénom</label>
                  <input
                    type="text"
                    value={personalInfo.firstName}
                    onChange={(e) => setPersonalInfo({ ...personalInfo, firstName: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Nom</label>
                  <input
                    type="text"
                    value={personalInfo.lastName}
                    onChange={(e) => setPersonalInfo({ ...personalInfo, lastName: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Pays</label>
                  <select
                    value={selectedCountry ? selectedCountry.name : personalInfo.nationality}
                    onChange={(e) => {
                      const selected = countries.find((country) => country.name === e.target.value);
                      setSelectedCountry(selected);
                      setPersonalInfo({ ...personalInfo, nationality: selected?.name || '' });
                    }}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                  >
                    <option value="">Sélectionner un pays</option>
                    {countries.map((country) => (
                      <option key={country.isoCode} value={country.name}>
                        {country.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">État / Région</label>
                  <select
                    value={selectedState ? selectedState.name : personalInfo.neighborhood}
                    onChange={(e) => {
                      const selected = states.find((state) => state.name === e.target.value);
                      setSelectedState(selected);
                      setPersonalInfo({ ...personalInfo, neighborhood: selected?.name || '' });
                    }}
                    disabled={!selectedCountry}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                  >
                    <option value="">Sélectionner un état / région</option>
                    {states.map((state) => (
                      <option key={state.isoCode} value={state.name}>
                        {state.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Ville</label>
                  <select
                    value={personalInfo.city}
                    onChange={(e) => setPersonalInfo({ ...personalInfo, city: e.target.value })}
                    disabled={!selectedState}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                  >
                    <option value="">Sélectionner une ville</option>
                    {cities.map((city) => (
                      <option key={city.name} value={city.name}>
                        {city.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="relative">
                  <label className="block text-sm font-medium text-gray-700">Téléphone</label>
                  <ReactPhoneInput
                    country={'fr'} // Pays par défaut
                    value={personalInfo.phone}
                    onChange={(phone) => setPersonalInfo({ ...personalInfo, phone })}
                    inputStyle={{ width: '100%', paddingLeft: '48px' }}
                    containerClass="mt-1"
                    inputClass={`border ${isPhoneValid === false ? 'border-red-500' : isPhoneValid === true ? 'border-green-500' : 'border-gray-300'} rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500`}
                  />
                  {personalInfo.phone && (
                    <span className="absolute right-3 top-9 text-lg">
                      {isPhoneValid ? <FaCheckCircle className="text-green-500" /> : <FaExclamationCircle className="text-red-500" />}
                    </span>
                  )}
                  {phoneError && <p className="text-red-500 text-sm mt-1">{phoneError}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Genre</label>
                  <select
                    value={personalInfo.gender}
                    onChange={(e) => setPersonalInfo({ ...personalInfo, gender: e.target.value as Gender })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                  >
                    <option value="">Sélectionner...</option>
                    <option value="male">Homme</option>
                    <option value="female">Femme</option>
                    <option value="non-binary">Non-binaire</option>
                    <option value="prefer-not-to-say">Préfère ne pas dire</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Bio</label>
                <textarea
                  value={personalInfo.bio}
                  onChange={(e) => setPersonalInfo({ ...personalInfo, bio: e.target.value })}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                  rows={4}
                />
              </div>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                type="submit"
                disabled={isSubmitting.personalInfo}
                className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-400"
              >
                <FaSave className="mr-2" /> {isSubmitting.personalInfo ? 'Enregistrement...' : 'Enregistrer'}
              </motion.button>
            </form>
          </div>

          {/* Centres d’intérêt */}
          <div className="mb-8">
            <h2 className="text-lg font-semibold text-indigo-600 flex items-center gap-2 mb-4">
              <FaTags /> Centres d’intérêt
            </h2>
            <form onSubmit={handleInterestsSubmit} className="space-y-4">
              <div className="flex flex-wrap gap-2 mb-4">
                {predefinedInterests.map((interest) => (
                  <motion.button
                    key={interest}
                    type="button"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => addInterest(interest)}
                    className={`px-3 py-1 rounded-full text-sm ${
                      interests.includes(interest)
                        ? 'bg-indigo-600 text-white'
                        : 'bg-gray-200 text-gray-800'
                    }`}
                  >
                    {interest}
                  </motion.button>
                ))}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Ajouter un centre d’intérêt personnalisé
                </label>
                <input
                  type="text"
                  value={newInterest}
                  onChange={(e) => setNewInterest(e.target.value)}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                  disabled={isSubmitting.interests}
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {interests.map((interest) => (
                  <motion.div
                    key={interest}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.3 }}
                    className="flex items-center px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm"
                  >
                    {interest}
                    <button
                      type="button"
                      onClick={() => removeInterest(interest)}
                      className="ml-2 text-blue-600 hover:text-blue-800"
                    >
                      <FaTimes />
                    </button>
                  </motion.div>
                ))}
              </div>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                type="submit"
                disabled={isSubmitting.interests}
                className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-400"
              >
                <FaSave className="mr-2" /> {isSubmitting.interests ? 'Enregistrement...' : 'Enregistrer'}
              </motion.button>
            </form>
          </div>

          {/* Langues */}
          <div className="mb-8">
            <h2 className="text-lg font-semibold text-indigo-600 flex items-center gap-2 mb-4">
              <FaLanguage /> Langues
            </h2>
            <form onSubmit={handleLanguagesSubmit} className="space-y-4">
              <div className="flex flex-wrap gap-2 mb-4">
                {predefinedLanguages.map((language) => (
                  <motion.button
                    key={language}
                    type="button"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => addLanguage(language)}
                    className={`px-3 py-1 rounded-full text-sm ${
                      languages.includes(language)
                        ? 'bg-indigo-600 text-white'
                        : 'bg-gray-200 text-gray-800'
                    }`}
                  >
                    {language}
                  </motion.button>
                ))}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Ajouter une langue personnalisée
                </label>
                <input
                  type="text"
                  value={newLanguage}
                  onChange={(e) => setNewLanguage(e.target.value)}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                  disabled={isSubmitting.languages}
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {languages.map((language) => (
                  <motion.div
                    key={language}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.3 }}
                    className="flex items-center px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm"
                  >
                    {language}
                    <button
                      type="button"
                      onClick={() => removeLanguage(language)}
                      className="ml-2 text-blue-600 hover:text-blue-800"
                    >
                      <FaTimes />
                    </button>
                  </motion.div>
                ))}
              </div>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                type="submit"
                disabled={isSubmitting.languages}
                className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-400"
              >
                <FaSave className="mr-2" /> {isSubmitting.languages ? 'Enregistrement...' : 'Enregistrer'}
              </motion.button>
            </form>
          </div>

          {/* Réseaux sociaux */}
          <div className="mb-8">
            <h2 className="text-lg font-semibold text-indigo-600 flex items-center gap-2 mb-4">
              <FaLinkedin /> Réseaux sociaux
            </h2>
            <form onSubmit={handleSocialLinksSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">LinkedIn</label>
                <input
                  type="url"
                  value={socialLinks?.linkedin ?? ''}
                  onChange={(e) => setSocialLinks({ ...socialLinks, linkedin: e.target.value || undefined })}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">GitHub</label>
                <input
                  type="url"
                  value={socialLinks?.github ?? ''}
                  onChange={(e) => setSocialLinks({ ...socialLinks, github: e.target.value || undefined })}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Twitter</label>
                <input
                  type="url"
                  value={socialLinks?.twitter ?? ''}
                  onChange={(e) => setSocialLinks({ ...socialLinks, twitter: e.target.value || undefined })}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Facebook</label>
                <input
                  type="url"
                  value={socialLinks?.facebook ?? ''}
                  onChange={(e) => setSocialLinks({ ...socialLinks, facebook: e.target.value || undefined })}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Instagram</label>
                <input
                  type="url"
                  value={socialLinks?.instagram ?? ''}
                  onChange={(e) => setSocialLinks({ ...socialLinks, instagram: e.target.value || undefined })}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                type="submit"
                disabled={isSubmitting.socialLinks}
                className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-400"
              >
                <FaSave className="mr-2" /> {isSubmitting.socialLinks ? 'Enregistrement...' : 'Enregistrer'}
              </motion.button>
            </form>
          </div>

          {/* Informations du candidat */}
          {user.role === 'candidate' && (
            <div className="mb-8">
              <h2 className="text-lg font-semibold text-indigo-600 flex items-center gap-2 mb-4">
                <FaUser /> Informations du candidat
              </h2>
              <form onSubmit={handleCandidateInfoSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Type de candidat</label>
                  <select
                    value={candidateInfo.candidateType ?? ''}
                    onChange={(e) => setCandidateInfo({ ...candidateInfo, candidateType: e.target.value as CandidateType })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                  >
                    <option value="">Sélectionner un type</option>
                    <option value="student">Étudiant</option>
                    <option value="unemployed">Sans emploi</option>
                    <option value="worker">Travailleur</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Disponibilité</label>
                  <select
                    value={candidateInfo.availability}
                    onChange={(e) => setCandidateInfo({ ...candidateInfo, availability: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                  >
                    <option value="">Sélectionner une disponibilité</option>
                    {availabilityOptions.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Compétences</label>
                  <div className="flex flex-wrap gap-2 mb-4">
                    {predefinedSkills.map((skill) => (
                      <motion.button
                        key={skill}
                        type="button"
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => addSkill(skill)}
                        className={`px-3 py-1 rounded-full text-sm ${
                          candidateInfo.skills.includes(skill)
                            ? 'bg-indigo-600 text-white'
                            : 'bg-gray-200 text-gray-800'
                        }`}
                      >
                        {skill}
                      </motion.button>
                    ))}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Ajouter une compétence personnalisée
                    </label>
                    <input
                      type="text"
                      value={newSkill}
                      onChange={(e) => setNewSkill(e.target.value)}
                      className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                      disabled={isSubmitting.candidateInfo}
                    />
                  </div>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {candidateInfo.skills.map((skill) => (
                      <motion.div
                        key={skill}
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.3 }}
                        className="flex items-center px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm"
                      >
                        {skill}
                        <button
                          type="button"
                          onClick={() => removeSkill(skill)}
                          className="ml-2 text-blue-600 hover:text-blue-800"
                        >
                          <FaTimes />
                        </button>
                      </motion.div>
                    ))}
                  </div>
                </div>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  type="submit"
                  disabled={isSubmitting.candidateInfo}
                  className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-400"
                >
                  <FaSave className="mr-2" /> {isSubmitting.candidateInfo ? 'Enregistrement...' : 'Enregistrer'}
                </motion.button>
              </form>
            </div>
          )}

          {/* Upload CV */}
          {user.role === 'candidate' && (
            <div className="mb-8">
              <h2 className="text-lg font-semibold text-indigo-600 flex items-center gap-2 mb-4">
                <FaUser /> Upload CV
              </h2>
              <form onSubmit={handleCVUpload} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Charger un CV (PDF)</label>
                  <input
                    type="file"
                    accept="application/pdf"
                    onChange={(e) => setCvFile(e.target.files ? e.target.files[0] : null)}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                  />
                  {user.cvUrl && (
                    <a
                      href={user.cvUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-500 underline mt-2 inline-block"
                    >
                      Voir le CV actuel
                    </a>
                  )}
                </div>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  type="submit"
                  disabled={isSubmitting.cv || !cvFile}
                  className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-400"
                >
                  <FaSave className="mr-2" /> {isSubmitting.cv ? 'Enregistrement...' : 'Enregistrer CV'}
                </motion.button>
              </form>
            </div>
          )}

          {/* Formation */}
          {user.role === 'candidate' && (
            <div className="mb-8">
              <h2 className="text-lg font-semibold text-indigo-600 flex items-center gap-2 mb-4">
                <FaGraduationCap /> Formation
              </h2>
              <div className="space-y-4 mb-4">
                {educations.map((edu) => (
                  <motion.div
                    key={edu.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                    className="border-l-4 border-indigo-200 pl-4 relative"
                  >
                    <p className="font-medium">{edu.degree} - {edu.fieldOfStudy}</p>
                    <p className="text-gray-600">{edu.institution}</p>
                    <p className="text-gray-600">
                      {edu.startDate?.toLocaleDateString('fr-FR')} {edu.endDate ? `- ${edu.endDate.toLocaleDateString('fr-FR')}` : ' (en cours)'}
                    </p>
                    {edu.grade && <p className="text-gray-600"><strong>Mention :</strong> {edu.grade}</p>}
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => handleEducationDelete(edu.id)}
                      className="absolute top-0 right-0 text-red-600 hover:text-red-800"
                    >
                      <FaTrash />
                    </motion.button>
                  </motion.div>
                ))}
              </div>
              <form onSubmit={handleEducationSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Niveau d’études</label>
                  <select
                    value={newEducation.level}
                    onChange={(e) => setNewEducation({ ...newEducation, level: e.target.value as EducationLevel })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                  >
                    <option value="">Sélectionner un niveau</option>
                    {Object.values(EducationLevel).map((level) => (
                      <option key={level} value={level}>
                        {level}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Diplôme</label>
                  <input
                    type="text"
                    value={newEducation.degree}
                    onChange={(e) => setNewEducation({ ...newEducation, degree: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Établissement</label>
                  <input
                    type="text"
                    value={newEducation.institution}
                    onChange={(e) => setNewEducation({ ...newEducation, institution: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Domaine d’études</label>
                  <input
                    type="text"
                    value={newEducation.fieldOfStudy}
                    onChange={(e) => setNewEducation({ ...newEducation, fieldOfStudy: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Date de début</label>
                  <input
                    type="date"
                    value={newEducation.startDate}
                    onChange={(e) => setNewEducation({ ...newEducation, startDate: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Date de fin (optionnel)</label>
                  <input
                    type="date"
                    value={newEducation.endDate}
                    onChange={(e) => setNewEducation({ ...newEducation, endDate: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Mention (optionnel)</label>
                  <input
                    type="text"
                    value={newEducation.grade}
                    onChange={(e) => setNewEducation({ ...newEducation, grade: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  type="submit"
                  disabled={isSubmitting.education}
                  className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-400"
                >
                  <FaSave className="mr-2" /> {isSubmitting.education ? 'Enregistrement...' : 'Ajouter Formation'}
                </motion.button>
              </form>
            </div>
          )}

          {/* Expérience */}
          {user.role === 'candidate' && (
            <div className="mb-8">
              <h2 className="text-lg font-semibold text-indigo-600 flex items-center gap-2 mb-4">
                <FaBriefcase /> Expérience
              </h2>
              <div className="space-y-4 mb-4">
                {experiences.map((exp) => {
                 var enddates=new Date(exp.endDate as Date)
                 var startdates=new Date(exp.startDate)
                 return(
                  <motion.div
                    key={exp.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                    className="border-l-4 border-indigo-200 pl-4 relative"
                  >
                    <p className="font-medium">{exp.title} - {exp.company}</p>
                    <p className="text-gray-600">
                      {startdates.toLocaleDateString('fr-FR') }{exp.endDate ? `- ${enddates.toLocaleDateString('fr-FR')}` : ' (en cours)'}
                    </p>
                    <p className="text-gray-600">{exp.description}</p>
                    {exp.location && <p className="text-gray-600"><strong>Lieu :</strong> {exp.location}</p>}
                    {exp.achievements && exp.achievements.length > 0 && (
                      <ul className="list-disc ml-5 mt-2 text-gray-600">
                        {exp.achievements.map((ach, i) => (
                          <li key={i}>{ach}</li>
                        ))}
                      </ul>
                    )}
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => handleExperienceDelete(exp.id)}
                      className="absolute top-0 right-0 text-red-600 hover:text-red-800"
                    >
                      <FaTrash />
                    </motion.button>
                  </motion.div>
                )})}
              </div>
              <form onSubmit={handleExperienceSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Titre</label>
                  <input
                    type="text"
                    value={newExperience.title}
                    onChange={(e) => setNewExperience({ ...newExperience, title: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Entreprise</label>
                  <input
                    type="text"
                    value={newExperience.company}
                    onChange={(e) => setNewExperience({ ...newExperience, company: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Lieu</label>
                  <input
                    type="text"
                    value={newExperience.location}
                    onChange={(e) => setNewExperience({ ...newExperience, location: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Date de début</label>
                  <input
                    type="date"
                    value={newExperience.startDate}
                    onChange={(e) => setNewExperience({ ...newExperience, startDate: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Date de fin (optionnel)</label>
                  <input
                    type="date"
                    value={newExperience.endDate}
                    onChange={(e) => setNewExperience({ ...newExperience, endDate: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Description</label>
                  <textarea
                    value={newExperience.description}
                    onChange={(e) => setNewExperience({ ...newExperience, description: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    rows={4}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Réalisations (optionnel)</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newAchievement}
                      onChange={(e) => setNewAchievement(e.target.value)}
                      className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    />
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      type="button"
                      onClick={addAchievement}
                      className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                    >
                      Ajouter
                    </motion.button>
                  </div>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {newExperience.achievements.map((achievement) => (
                      <motion.div
                        key={achievement}
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.3 }}
                        className="flex items-center px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm"
                      >
                        {achievement}
                        <button
                          type="button"
                          onClick={() => removeAchievement(achievement)}
                          className="ml-2 text-blue-600 hover:text-blue-800"
                        >
                          <FaTimes />
                        </button>
                      </motion.div>
                    ))}
                  </div>
                </div>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  type="submit"
                  disabled={isSubmitting.experience}
                  className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-400"
                >
                  <FaSave className="mr-2" /> {isSubmitting.experience ? 'Enregistrement...' : 'Ajouter Expérience'}
                </motion.button>
              </form>
            </div>
          )}

          {/* Bouton retour */}
          <motion.div
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="mt-6"
          >
            <a
              href="/candidate/profile"
              className="inline-block px-6 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700"
            >
              Retour au profil
            </a>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}