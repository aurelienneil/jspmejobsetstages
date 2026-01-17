'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { auth, db, storage } from '@/infrastructure/firebase/config';
import { doc, updateDoc, getDoc, query, collection, where, getDocs } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { FaCheckCircle, FaSpinner } from 'react-icons/fa';
import { useAlert } from '@/presentation/components/AlertProvider';
import { CandidateType, Gender, MaritalStatus } from '@/domain/entities/User';
import { useSession } from 'next-auth/react';
import PhoneInput from 'react-phone-input-2'
import 'react-phone-input-2/lib/style.css'
import { Country, State, City } from "country-state-city";
interface Option {
  id: string;
  name: string;
}

interface PersonalInfoFormProps {
  role: 'candidate' | 'recruiter' | '';
  setStep: (step: number) => void;
}

const PersonalInfoForm: React.FC<PersonalInfoFormProps> = ({ role, setStep }) => {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [pseudo, setPseudo] = useState('');
  const [gender, setGender] = useState<Gender | ''>('');
  const [maritalStatus, setMaritalStatus] = useState<MaritalStatus | ''>('');
  const [birthDate, setBirthDate] = useState('');
  const [nationality, setNationality] = useState('');
  const [phone, setPhone] = useState('');
  // tu peux supprimer phoneCountry
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('');
  const [candidateType, setCandidateType] = useState<CandidateType | ''>('');
  const [entityName, setEntityName] = useState('');
  const [recruiterType, setRecruiterType] = useState('');
  const [profilePicture, setProfilePicture] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [phoneChecking, setPhoneChecking] = useState(false);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [phoneValid, setPhoneValid] = useState(false);
  const [pseudoChecking, setPseudoChecking] = useState(false);
  const [pseudoError, setPseudoError] = useState<string | null>(null);
  const [pseudoValid, setPseudoValid] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [countries, setCountries] = useState<Option[]>([]);
  const [cities, setCities] = useState<Option[]>([]);

  const { showAlert } = useAlert();
  const {data:session,status}=useSession()
  const user=session?.user as any
  // Charger les données utilisateur existantes depuis Firestore
  useEffect(() => {
      if (status !== "authenticated" || !user?.id) return; // ✅ on attend la session
    const fetchUserData = async () => {
      const UserId=(user).id
      try {
        const userDocRef = doc(db, 'users', UserId);
        const userDoc = await getDoc(userDocRef);
        if (userDoc.exists()) {
          const data = userDoc.data();
          setFirstName(data.firstName || '');
          setLastName(data.lastName || '');
          setPseudo(data.pseudo || '');
          setGender(data.gender || '');
          setMaritalStatus(data.maritalStatus || '');
          setBirthDate(data.birthDate || '');
          setNationality(data.nationality || '');
          setPhone(data.phone ? data.phone : '');
          setAddress(data.address || '');
          setCity(data.city || '');
          setNeighborhood(data.neighborhood || '');
          setPostalCode(data.postalCode || '');
          setCountry(data.country || '');
          if (role === 'candidate') {
            setCandidateType(data.candidateType || '');
          }
          if (role === 'recruiter') {
            setEntityName(data.entityName || '');
            setRecruiterType(data.recruiterType || '');
          }
        }
      } catch (err) {
        console.error('[PersonalInfoForm] Erreur lors du chargement des données utilisateur:', err);
        showAlert('Erreur lors du chargement de vos informations.', 'error');
      }
    };

    fetchUserData();
  }, [role, showAlert]);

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

  // Vérification du numéro de téléphone
  useEffect(() => {
    if (!phone) {
      setPhoneError(null);
      setPhoneValid(false);
      return;
    }

    const checkPhone = async () => {
      setPhoneChecking(true);
      setPhoneError(null);
      setPhoneValid(false);

      const phoneRegex = /^(\+237|237)?[6-7][0-9]{8}$/;
      if (!phoneRegex.test(phone)) {
        setPhoneError('Numéro de téléphone invalide. Utilisez le format +2376xxxxxxxx ou 6xxxxxxxx.');
        setPhoneChecking(false);
        return;
      }

      try {
        const normalizedPhone = phone.startsWith('+237') ? phone : `+237${phone}`;
        const q = query(collection(db, 'users'), where('phone', '==', normalizedPhone));
        const querySnapshot = await getDocs(q);

        // Exclure l'utilisateur actuel de la vérification
        const otherUsersWithPhone = querySnapshot.docs.filter(
          (doc) => doc.id !== auth.currentUser?.uid
        );

        if (otherUsersWithPhone.length > 0) {
          setPhoneError('Ce numéro de téléphone est déjà utilisé.');
        } else {
          setPhoneValid(true);
        }
      } catch (err: any) {
        console.error('[PersonalInfoForm] Erreur lors de la vérification du téléphone:', err);
        setPhoneError('Erreur lors de la vérification du numéro.');
      } finally {
        setPhoneChecking(false);
      }
    };

    const debounce = setTimeout(checkPhone, 500);
    return () => clearTimeout(debounce);
  }, [phone]);

  // Vérification du pseudo
  useEffect(() => {
    if (!pseudo) {
      setPseudoError(null);
      setPseudoValid(true);
      return;
    }

    const checkPseudo = async () => {
      setPseudoChecking(true);
      setPseudoError(null);
      setPseudoValid(false);

      // Exemple : lettres minuscules, chiffres, _, -, . et minimum 8 caractères
      const pseudoRegex = /^[a-z0-9_.-]{8,}$/;

      if (!pseudoRegex.test(pseudo)) {
        setPseudoError(
          'Le pseudo doit contenir au moins 8 caractères (lettres minuscules, chiffres, _, - ou .).'
        );
        setPseudoChecking(false);
        return;
      }

      try {
        const q = query(collection(db, 'users'), where('pseudo', '==', pseudo));
        const querySnapshot = await getDocs(q);

        // Exclure l'utilisateur actuel de la vérification
        const otherUsersWithPseudo = querySnapshot.docs.filter(
          (doc) => doc.id !== auth.currentUser?.uid
        );

        if (otherUsersWithPseudo.length > 0) {
          setPseudoError('Ce pseudo est déjà utilisé.');
        } else {
          setPseudoValid(true);
        }
      } catch (err: any) {
        console.error('[PersonalInfoForm] Erreur lors de la vérification du pseudo:', err);
        setPseudoError('Erreur lors de la vérification du pseudo.');
      } finally {
        setPseudoChecking(false);
      }
    };

    const debounce = setTimeout(checkPseudo, 500);
    return () => clearTimeout(debounce);
  }, [pseudo]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
console.log(session)
    // Validation des champs communs
    const commonFieldsValid =
      role &&
      firstName &&
      lastName &&
      gender &&
      maritalStatus &&
      birthDate &&
      nationality &&
      phone &&
      phoneValid &&
      address &&
      city &&
      country &&
      (!pseudo || pseudoValid);

    // Validation spécifique aux candidats
    const candidateFieldsValid = role !== 'candidate' || candidateType;

    // Validation spécifique aux recruteurs
    const recruiterFieldsValid = role !== 'recruiter' || (entityName && recruiterType);

    if (!commonFieldsValid || !candidateFieldsValid || !recruiterFieldsValid) {
      setError('Veuillez remplir tous les champs obligatoires et vérifier le numéro de téléphone/pseudo.');
      showAlert('Veuillez remplir tous les champs obligatoires.', 'error');
      return;
    }

    setLoading(true);

    try {
      const userId = await (session?.user as any)?.id;
      if (!userId) {
        throw new Error('Utilisateur non connecté.');
      }

      let profilePictureUrl = '';
      if (profilePicture) {
        const storageRef = ref(storage, `users/${userId}/profile-picture.jpg`);
        await uploadBytes(storageRef, profilePicture);
        profilePictureUrl = await getDownloadURL(storageRef);
      }

      const normalizedPhone = phone.startsWith('+237') ? phone : `+237${phone}`;

      // Données communes
      const userData: Record<string, any> = {
        firstName,
        lastName,
        pseudo: pseudo || null,
        gender,
        maritalStatus,
        birthDate,
        nationality,
        phone: normalizedPhone,
        address,
        city,
        neighborhood: neighborhood || null,
        postalCode: postalCode || null,
        country,
        profilePictureUrl: profilePictureUrl || null,
        privacySettings: {
          profileVisibility: 'public',
          messaging: 'connections_only',
          searchVisibility: {
            pseudo: 'public',
            email: 'private',
            phone: 'private',
          },
        },
        updatedAt: new Date().toISOString(),
      };

      // Ajouter les champs spécifiques aux candidats
      if (role === 'candidate') {
        userData.candidateType = candidateType;
      }

      // Ajouter les champs spécifiques aux recruteurs
      if (role === 'recruiter') {
        userData.entityName = entityName;
        userData.recruiterType = recruiterType;
      }

      await updateDoc(doc(db, 'users', userId), userData);

      showAlert('Informations personnelles enregistrées !', 'success');
      setStep(2);
    } catch (err: any) {
      console.error('[PersonalInfoForm] Erreur:', err);
      setError(err.message || 'Une erreur est survenue lors de l’enregistrement.');
      showAlert(err.message || 'Une erreur est survenue.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.form
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.3 }}
      onSubmit={handleSubmit}
      className="space-y-6"
    >
      {/* Section État civil - Commun à tous */}
      <div className="space-y-4">
        <h3 className="text-lg sm:text-xl font-semibold text-gray-800">État civil</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Prénom</label>
            <input
              type="text"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 text-sm sm:text-base"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Nom</label>
            <input
              type="text"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 text-sm sm:text-base"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Genre</label>
            <select
              value={gender}
              onChange={(e) => setGender(e.target.value as Gender)}
              className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 text-sm sm:text-base"
              required
            >
              <option value="">Sélectionner...</option>
              <option value="male">Homme</option>
              <option value="female">Femme</option>
              <option value="non-binary">Non-binaire</option>
              <option value="prefer-not-to-say">Ne souhaite pas préciser</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Situation matrimoniale</label>
            <select
              value={maritalStatus}
              onChange={(e) => setMaritalStatus(e.target.value as MaritalStatus)}
              className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 text-sm sm:text-base"
              required
            >
              <option value="">Sélectionner...</option>
              <option value="single">Célibataire</option>
              <option value="married">Marié(e)</option>
              <option value="divorced">Divorcé(e)</option>
              <option value="widowed">Veuf/Veuve</option>
              <option value="prefer-not-to-say">Ne souhaite pas préciser</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Date de naissance</label>
            <input
              type="date"
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
              className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 text-sm sm:text-base"
              required
            />
          </div>
          <select
            value={nationality}
            onChange={(e) => setNationality(e.target.value)}
            className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 text-sm sm:text-base"
            required
          >
            <option value="">Sélectionner une Nationalité </option>
            {countries.map((c) => (
              <option key={c.id} value={c.name}>{c.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Section Identité - Commun à tous */}
      <div className="space-y-4">
        <h3 className="text-lg sm:text-xl font-semibold text-gray-800">Identité</h3>
        <div className="relative">
          <label className="block text-sm font-medium text-gray-700">Pseudo (obligatoire)</label>
          <input
            type="text"
            value={pseudo}
            onChange={(e) => setPseudo(e.target.value)}
            required
            className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 text-sm sm:text-base"
          />
          {pseudoChecking && (
            <FaSpinner className="absolute right-3 top-9 w-5 h-5 text-blue-500 animate-spin" />
          )}
          {pseudoValid && pseudo && !pseudoChecking && (
            <FaCheckCircle className="absolute right-3 top-9 w-5 h-5 text-green-500" />
          )}
          {pseudoError && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3 }}
              className="text-red-500 text-sm mt-1"
            >
              {pseudoError}
            </motion.p>
          )}
        </div>
      </div>

      {/* Section Informations de contact - Commun à tous */}
      <div className="space-y-4">
        <h3 className="text-lg sm:text-xl font-semibold text-gray-800">Informations de contact</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="relative">
            <label className="block text-sm font-medium text-gray-700">Numéro de téléphone</label>
            <div className="flex">
              <PhoneInput
                country={'cm'}
                value={phone}
                onChange={(value: string) => setPhone('+' + value)}
                inputClass="!w-full !py-2 !px-8 !border !border-gray-300 !rounded-md"
                buttonClass="!border-gray-300"
                dropdownClass="!text-sm"
              />
              
              {phoneChecking && (
                <FaSpinner className="absolute right-3 top-9 w-5 h-5 text-blue-500 animate-spin" />
              )}
              {phoneValid && !phoneChecking && (
                <FaCheckCircle className="absolute right-3 top-9 w-5 h-5 text-green-500" />
              )}
            </div>
            {phoneError && (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.3 }}
                className="text-red-500 text-sm mt-1"
              >
                {phoneError}
              </motion.p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Adresse</label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 text-sm sm:text-base"
              required
            />
          </div>
          <div>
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
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">Ville</label>
          <select
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 text-sm sm:text-base"
            required
          >
            <option value="">Sélectionner une ville</option>
            {cities.map((c) => (
              <option key={`${c.name}-${c.id}`}  value={c.name}>{c.name}</option>
            ))}
          </select>
        </div>

         <div>
  <label className="block text-sm font-medium text-gray-700">Quartier (optionnel)</label>
  <input
    type="text"
    value={neighborhood}
    onChange={(e) => setNeighborhood(e.target.value)}
    placeholder="Entrez votre quartier"
    className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 text-sm sm:text-base"
  />
</div>

          <div>
            <label className="block text-sm font-medium text-gray-700">Code postal (optionnel)</label>
            <input
              type="text"
              value={postalCode}
              onChange={(e) => setPostalCode(e.target.value)}
              className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 text-sm sm:text-base"
            />
          </div>
        </div>
      </div>

      {/* Section spécifique aux candidats */}
      {role === 'candidate' && (
        <div className="space-y-4">
          <h3 className="text-lg sm:text-xl font-semibold text-gray-800">Type de candidat</h3>
          <select
            value={candidateType}
            onChange={(e) => setCandidateType(e.target.value as CandidateType)}
            className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 text-sm sm:text-base"
            required
          >
            <option value="">Sélectionner...</option>
            <option value="student">Étudiant</option>
            <option value="unemployed">Sans emploi</option>
            <option value="worker">Travailleur</option>
            <option value="freelancer">Freelance</option>
          </select>
        </div>
      )}

      {/* Section spécifique aux recruteurs */}
      {role === 'recruiter' && (
        <div className="space-y-4">
          <h3 className="text-lg sm:text-xl font-semibold text-gray-800">Informations de l’entité</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Nom de l’entité</label>
              <input
                type="text"
                value={entityName}
                onChange={(e) => setEntityName(e.target.value)}
                className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 text-sm sm:text-base"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Type de recruteur</label>
              <select
                value={recruiterType}
                onChange={(e) => setRecruiterType(e.target.value)}
                className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 text-sm sm:text-base"
                required
              >
                <option value="">Sélectionner...</option>
                <option value="company">Entreprise</option>
                <option value="individual">Individuel</option>
                <option value="agency">Agence</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Photo de profil - Commun à tous */}
      <div className="space-y-4">
        <h3 className="text-lg sm:text-xl font-semibold text-gray-800">Photo de profil (optionnel)</h3>
        <input
          type="file"
          accept="image/*"
          onChange={(e) => setProfilePicture(e.target.files?.[0] || null)}
          className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 text-sm sm:text-base"
        />
      </div>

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

      <motion.button
        type="submit"
        disabled={(loading || phoneChecking || !phoneValid || pseudoChecking || (pseudo && !pseudoValid) as any)}
        whileHover={{ scale: 1.05, boxShadow: '0 4px 12px rgba(0, 0, 0, 0.2)' }}
        whileTap={{ scale: 0.95 }}
        className="w-full bg-blue-600 text-white py-2 rounded-md hover:bg-blue-700 disabled:bg-blue-400 text-sm sm:text-base"
      >
        {loading ? 'Enregistrement...' : 'Enregistrer et continuer'}
      </motion.button>
    </motion.form>
  );
};

export default PersonalInfoForm;