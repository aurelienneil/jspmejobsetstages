'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { auth, db } from '@/infrastructure/firebase/config';
import { collection, addDoc, getDocs } from 'firebase/firestore';
import { useRouter } from 'next/navigation';
import { useAlert } from '@/presentation/components/AlertProvider';
import 'react-phone-input-2/lib/style.css'
import { Country, State, City } from "country-state-city";
interface Education {
  id?: string;
  level: string;
  fieldOfStudy: string | null;
  institution: string;
  country: string;
  startYear: number;
  endYear: number | null;
  createdAt:string;
}

interface EducationInfoFormProps {
  role: 'candidate' | 'recruiter' | '';
}
interface Option {
  id: string;
  name: string;
}
const EducationInfoForm: React.FC<EducationInfoFormProps> = ({ role }) => {
  const [educations, setEducations] = useState<Education[]>([]);
  const [level, setLevel] = useState('');
  const [fieldOfStudy, setFieldOfStudy] = useState('');
  const [institution, setInstitution] = useState('');
  const [country, setCountry] = useState('');
  const [startYear, setStartYear] = useState('');
  const [endYear, setEndYear] = useState('');
  const [isOngoing, setIsOngoing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [countries, setCountries] = useState<Option[]>([]);
  const [cities, setCities] = useState<Option[]>([]);
  const [city, setCity] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const router = useRouter();
  const { showAlert } = useAlert();

  // Liste des niveaux d'études (anglophone et francophone)
  const educationLevels = [
    // Francophone
    'BEPC',
    'Probatoire',
    'Baccalauréat',
    'BTS',
    'Licence',
    'Master',
    'Doctorat',
    // Anglophone
    'O-Level',
    'A-Level',
    'Higher National Diploma (HND)',
    'Bachelor',
    'Master’s Degree',
    'PhD',
  ];

  // Charger les formations existantes
  useEffect(() => {
    const fetchEducations = async () => {
      if (!auth.currentUser) return;

      try {
        const educationsRef = collection(db, `users/${auth.currentUser.uid}/educations`);
        const snapshot = await getDocs(educationsRef);
        setEducations(
          snapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
          })) as Education[]
        );
      } catch (err) {
        console.error('[EducationInfoForm] Erreur lors du chargement des formations:', err);
        showAlert('Erreur lors du chargement des formations.', 'error');
      }
    };

    fetchEducations();
  }, [showAlert]);
// Charger les pays depuis react
useEffect(() => {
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
}, [showAlert]);

// Charger les villes lorsque le pays change
useEffect(() => {
  const fetchCities = async () => {
    setCity('');
    setNeighborhood('');
    if (!country) {
      setCities([]);
      return;
    }

    try {
      const selectedCountry = countries.find((c) => c.name === country);
      if (selectedCountry) {
        const citiesList = City.getCitiesOfCountry(selectedCountry.id)?.map((c) => ({
          id: c.name,
          name: c.name,
        }));
        setCities(citiesList as any);
      } else {
        setCities([]);
      }
    } catch (err) {
      console.error('[PersonalInfoForm] Erreur lors du chargement des villes:', err);
      showAlert('Erreur lors du chargement des villes.', 'error');
    }
  };

  fetchCities();
}, [country, countries, showAlert]);

  // Ajouter une formation
  const handleAddEducation = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const currentYear = new Date().getFullYear();
    const startYearNum = parseInt(startYear);
    const endYearNum = endYear ? parseInt(endYear) : null;

    if (!level || !institution || !country || !startYear) {
      setError('Veuillez remplir tous les champs obligatoires.');
      showAlert('Veuillez remplir tous les champs obligatoires.', 'error');
      return;
    }

    if (startYearNum > currentYear || (endYearNum && endYearNum < startYearNum)) {
      setError('Les années saisies sont invalides.');
      showAlert('Les années saisies sont invalides.', 'error');
      return;
    }

    setLoading(true);

    try {
      const userId = auth.currentUser?.uid;
      if (!userId) {
        throw new Error('Utilisateur non connecté.');
      }

      const educationData: Education = {
        level,
        fieldOfStudy: fieldOfStudy.trim() || null,
        institution: institution.trim(),
        country,
        startYear: startYearNum,
        endYear: isOngoing ? null : endYearNum,
        createdAt: new Date().toISOString(),
      };

      const docRef = await addDoc(collection(db, `users/${userId}/educations`), educationData);
      setEducations([...educations, { id: docRef.id, ...educationData }]);
      setLevel('');
      setFieldOfStudy('');
      setInstitution('');
      setCountry('');
      setStartYear('');
      setEndYear('');
      setIsOngoing(false);
      showAlert('Formation ajoutée avec succès !', 'success');
    } catch (err: any) {
      console.error('[EducationInfoForm] Erreur lors de l’ajout de la formation:', err);
      setError(err.message || 'Une erreur est survenue.');
      showAlert(err.message || 'Une erreur est survenue.', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Supprimer une formation
  const handleRemoveEducation = (id: string) => {
    setEducations(educations.filter((edu) => edu.id !== id));
    // Note : La suppression réelle dans Firestore peut être ajoutée si nécessaire
  };

  // Compléter le profil
  const handleCompleteProfile = async () => {
    if (role === 'candidate' && educations.length === 0) {
      setError('Veuillez ajouter au moins une formation.');
      showAlert('Veuillez ajouter au moins une formation.', 'error');
      return;
    }

    setLoading(true);

    try {
      const userId = auth.currentUser?.uid;
      if (!userId) {
        throw new Error('Utilisateur non connecté.');
      }

      // Rediriger vers le tableau de bord
      showAlert('Profil complété avec succès !', 'success');
      router.push(`/${role}/dashboard`);
    } catch (err: any) {
      console.error('[EducationInfoForm] Erreur:', err);
      setError(err.message || 'Une erreur est survenue.');
      showAlert(err.message || 'Une erreur est survenue.', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Passer l'étape (optionnel pour les candidats, non disponible pour les recruteurs)
  const handleSkip = async () => {
    try {
      const userId = auth.currentUser?.uid;
      if (!userId) {
        throw new Error('Utilisateur non connecté.');
      }

      showAlert('Étape des formations passée.', 'success');
      router.push(`/${role}/dashboard`);
    } catch (err: any) {
      console.error('[EducationInfoForm] Erreur:', err);
      setError(err.message || 'Une erreur est survenue.');
      showAlert(err.message || 'Une erreur est survenue.', 'error');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <h3 className="text-lg sm:text-xl font-semibold text-gray-800">Informations sur l’éducation</h3>
      <p className="text-sm text-gray-600">
        Ajoutez vos formations pour compléter votre profil. Les candidats doivent ajouter au moins une
        formation. Vous pouvez passer cette étape, mais nous vous conseillons de la compléter.
      </p>

      {/* Formulaire pour ajouter une formation */}
      <form onSubmit={handleAddEducation} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Niveau d’études</label>
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 text-sm sm:text-base"
              required
            >
              <option value="">Sélectionner...</option>
              {educationLevels.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Domaine d’études (optionnel)</label>
            <input
              type="text"
              value={fieldOfStudy}
              onChange={(e) => setFieldOfStudy(e.target.value)}
              className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 text-sm sm:text-base"
              placeholder="Ex. Informatique"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Établissement</label>
            <input
              type="text"
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
              className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 text-sm sm:text-base"
              placeholder="Ex. Lycée de Douala"
              required
            />
          </div>
          <label className="block text-sm font-medium text-gray-700">Pays</label>
          <select
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 text-sm sm:text-base"
            required
          >
            <option value="">Sélectionner un pays</option>
            {countries.map((c) => (
              <option key={c.id} value={c.name}>{c.name}</option>
            ))}
          </select>
          <div>
            <label className="block text-sm font-medium text-gray-700">Année de début</label>
            <input
              type="number"
              value={startYear}
              onChange={(e) => setStartYear(e.target.value)}
              className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 text-sm sm:text-base"
              placeholder="Ex. 2020"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Année de fin (optionnel)</label>
            <input
              type="number"
              value={endYear}
              onChange={(e) => setEndYear(e.target.value)}
              disabled={isOngoing}
              className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 text-sm sm:text-base disabled:bg-gray-100"
              placeholder="Ex. 2023"
            />
            <label className="flex items-center mt-2 text-sm text-gray-600">
              <input
                type="checkbox"
                checked={isOngoing}
                onChange={(e) => {
                  setIsOngoing(e.target.checked);
                  if (e.target.checked) setEndYear('');
                }}
                className="mr-2"
              />
              Formation en cours
            </label>
          </div>
        </div>
        <motion.button
          type="submit"
          disabled={loading}
          whileHover={{ scale: 1.05, boxShadow: '0 4px 12px rgba(0, 0, 0, 0.2)' }}
          whileTap={{ scale: 0.95 }}
          className="w-full bg-blue-600 text-white py-2 rounded-md hover:bg-blue-700 disabled:bg-blue-400 text-sm sm:text-base"
        >
          {loading ? 'Ajout en cours...' : 'Ajouter la formation'}
        </motion.button>
      </form>

      {/* Liste des formations ajoutées */}
      {educations.length > 0 && (
        <div className="mt-6">
          <h4 className="text-sm font-medium text-gray-700">Vos formations :</h4>
          <div className="mt-2 space-y-4">
            {educations.map((edu) => (
              <div
                key={edu.id}
                className="flex items-center justify-between p-4 bg-blue-50 rounded-md"
              >
                <div>
                  <p className="text-sm font-medium text-gray-800">
                    {edu.level} {edu.fieldOfStudy ? `- ${edu.fieldOfStudy}` : ''}
                  </p>
                  <p className="text-sm text-gray-600">
                    {edu.institution}, {edu.country} ({edu.startYear}
                    {edu.endYear ? ` - ${edu.endYear}` : ' - En cours'})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveEducation(edu.id!)}
                  className="text-red-500 hover:text-red-700 text-sm"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {error && (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
          className="text-red-500 text-sm text-center"
        >
          {error}
        </motion.p>
      )}

      <div className="flex gap-4 mt-6">
        {role === 'candidate' && (
          <motion.button
            type="button"
            onClick={handleSkip}
            whileHover={{ scale: 1.05, boxShadow: '0 4px 12px rgba(0, 0, 0, 0.2)' }}
            whileTap={{ scale: 0.95 }}
            className="w-full bg-gray-300 text-gray-800 py-2 rounded-md hover:bg-gray-400 text-sm sm:text-base"
          >
            Passer
          </motion.button>
        )}
        <motion.button
          type="button"
          onClick={handleCompleteProfile}
          disabled={loading || (role === 'candidate' && educations.length === 0)}
          whileHover={{ scale: 1.05, boxShadow: '0 4px 12px rgba(0, 0, 0, 0.2)' }}
          whileTap={{ scale: 0.95 }}
          className="w-full bg-blue-600 text-white py-2 rounded-md hover:bg-blue-700 disabled:bg-blue-400 text-sm sm:text-base"
        >
          {loading ? 'Enregistrement...' : 'Compléter le profil'}
        </motion.button>
      </div>
    </motion.div>
  );
};

export default EducationInfoForm;