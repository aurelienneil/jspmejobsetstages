'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { auth, db } from '@/infrastructure/firebase/config';
import { doc, updateDoc, getDocs, collection } from 'firebase/firestore';
import { useRouter } from 'next/navigation';
import { useAlert } from '@/presentation/components/AlertProvider';
import { useSession } from 'next-auth/react';

interface InterestsFormProps {
  role: 'candidate' | 'recruiter' | '';
  setStep: (step: number) => void;
}

const InterestsForm: React.FC<InterestsFormProps> = ({ role, setStep }) => {
  
  const [interests, setInterests] = useState<string[]>([]);
  const [customInterest, setCustomInterest] = useState('');
  const [industry, setIndustry] = useState('');
  const [companyDescription, setCompanyDescription] = useState('');
  const [availableInterests, setAvailableInterests] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const{data :session,status}=useSession();
  const router = useRouter();
  const { showAlert } = useAlert();
  if(status=="loading") return
  // Charger les centres d'intérêt depuis Firestore
  useEffect(() => {
    const fetchInterests = async () => {
      try {
        const interestsSnap = await getDocs(collection(db, 'interests'));
        setAvailableInterests(interestsSnap.docs.map((doc) => ({ id: doc.id, name: doc.data().name })));
      } catch (err) {
        console.error('[InterestsForm] Erreur lors du chargement des intérêts:', err);
        showAlert('Erreur lors du chargement des centres d’intérêt.', 'error');
      }
    };

    fetchInterests();
  }, []);

  const addCustomInterest = () => {
    if (customInterest.trim() && !interests.includes(customInterest.trim())) {
      setInterests([...interests, customInterest.trim()]);
      setCustomInterest('');
    }
  };

  const removeInterest = (interest: string) => {
    setInterests(interests.filter((i) => i !== interest));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const userId = (session?.user as any).id;
      if (!userId) {
        throw new Error('Utilisateur non connecté.');
      }

      await updateDoc(doc(db, 'users', userId), {
        interests: role === 'candidate' ? interests : null,
        industry: role === 'recruiter' ? industry : null,
        companyDescription: role === 'recruiter' ? companyDescription : null,
        updatedAt: new Date().toISOString(),
      });

      showAlert('Centres d’intérêt enregistrés avec succès !', 'success');
      if (role === 'candidate') {
        setStep(3); // Passer à l’étape Éducation pour les candidats
      } else {
        router.push('/dashboard/recruiter'); // Rediriger directement pour les recruteurs
      }
    } catch (err: any) {
      console.error('[InterestsForm] Erreur:', err);
      setError(err.message || 'Une erreur est survenue.');
      showAlert(err.message || 'Une erreur est survenue.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const skipInterests = async () => {
    try {
      const userId = auth.currentUser?.uid;
      if (!userId) {
        throw new Error('Utilisateur non connecté.');
      }

      await updateDoc(doc(db, 'users', userId), {
        interests: [],
        updatedAt: new Date().toISOString(),
      });

      showAlert('Centres d’intérêt passés.', 'success');
      if (role === 'candidate') {
        setStep(3); // Passer à l’étape Éducation pour les candidats
      } else {
        router.push('/dashboard/recruiter'); // Rediriger directement pour les recruteurs
      }
    } catch (err: any) {
      console.error('[InterestsForm] Erreur:', err);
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
      {role === 'candidate' ? (
        <>
          <h3 className="text-lg sm:text-xl font-semibold text-gray-800">Centres d’intérêt</h3>
          <p className="text-sm text-gray-600">
            Ajoutez vos centres d’intérêt pour rendre votre profil plus attractif pour les recruteurs. Vous
            pouvez passer cette étape, mais nous vous conseillons de la compléter.
          </p>
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {availableInterests.map((interest) => (
                <button
                  key={interest.id}
                  type="button"
                  onClick={() =>
                    interests.includes(interest.name)
                      ? removeInterest(interest.name)
                      : setInterests([...interests, interest.name])
                  }
                  className={`px-3 py-1 rounded-full text-sm ${
                    interests.includes(interest.name)
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-200 text-gray-700'
                  } hover:bg-blue-500 hover:text-white transition-colors`}
                >
                  {interest.name}
                </button>
              ))}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Ajouter un intérêt personnalisé</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={customInterest}
                  onChange={(e) => setCustomInterest(e.target.value)}
                  className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 text-sm sm:text-base"
                  placeholder="Ex. Photographie"
                />
                <button
                  type="button"
                  onClick={addCustomInterest}
                  className="mt-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm sm:text-base"
                >
                  Ajouter
                </button>
              </div>
            </div>
            {interests.length > 0 && (
              <div>
                <p className="text-sm font-medium text-gray-700">Vos centres d’intérêt :</p>
                <div className="flex flex-wrap gap-2 mt-2">
                  {interests.map((interest) => (
                    <div
                      key={interest}
                      className="flex items-center px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm"
                    >
                      {interest}
                      <button
                        type="button"
                        onClick={() => removeInterest(interest)}
                        className="ml-2 text-red-500 hover:text-red-700"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </>
      ) : (
        <>
          <h3 className="text-lg sm:text-xl font-semibold text-gray-800">Informations de l’entreprise</h3>
          <p className="text-sm text-gray-600">
            Fournissez des détails sur votre entreprise pour compléter votre profil de recruteur.
          </p>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Secteur d’activité</label>
              <select
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 text-sm sm:text-base"
                required
              >
                <option value="">Sélectionner...</option>
                <option value="technology">Technologie</option>
                <option value="education">Éducation</option>
                <option value="healthcare">Santé</option>
                <option value="finance">Finance</option>
                <option value="retail">Commerce</option>
                <option value="hospitality">Hôtellerie</option>
                <option value="other">Autre</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Description de l’entreprise</label>
              <textarea
                value={companyDescription}
                onChange={(e) => setCompanyDescription(e.target.value)}
                className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 text-sm sm:text-base"
                rows={4}
                required
              />
            </div>
          </div>
        </>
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

      <div className="flex gap-4">
        <motion.button
          type="button"
          onClick={role === 'candidate' ? skipInterests : handleSubmit}
          whileHover={{ scale: 1.05, boxShadow: '0 4px 12px rgba(0, 0, 0, 0.2)' }}
          whileTap={{ scale: 0.95 }}
          className="w-full bg-gray-300 text-gray-800 py-2 rounded-md hover:bg-gray-400 text-sm sm:text-base"
        >
          {role === 'candidate' ? 'Passer' : 'Compléter sans description'}
        </motion.button>
        <motion.button
          type="submit"
          onClick={handleSubmit}
          disabled={loading || (role === 'recruiter' && (!industry || !companyDescription))}
          whileHover={{ scale: 1.05, boxShadow: '0 4px 12px rgba(0, 0, 0, 0.2)' }}
          whileTap={{ scale: 0.95 }}
          className="w-full bg-blue-600 text-white py-2 rounded-md hover:bg-blue-700 disabled:bg-blue-400 text-sm sm:text-base"
        >
          {loading ? 'Enregistrement...' : 'Enregistrer et continuer'}
        </motion.button>
      </div>
    </motion.div>
  );
};

export default InterestsForm;