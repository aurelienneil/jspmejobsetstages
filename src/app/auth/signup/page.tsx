'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';
import Link from 'next/link';
import { createUserWithEmailAndPassword, sendEmailVerification, signInWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db } from '@/infrastructure/firebase/config';
import { useAlert } from '@/presentation/components/AlertProvider';
import { useRouter } from 'next/navigation';
import { signIn } from 'next-auth/react';
// 🧩 Utilitaire pour traduire les erreurs Firebase en messages clairs
const getFriendlyErrorMessage = (errorCode: string): string => {
  const map: Record<string, string> = {
    'auth/email-already-in-use': 'Cet email est déjà utilisé.',
    'auth/invalid-email': 'L’adresse email n’est pas valide.',
    'auth/weak-password': 'Le mot de passe est trop faible. Utilisez au moins 6 caractères.',
    'auth/missing-password': 'Veuillez saisir un mot de passe.',
    'auth/invalid-credential': 'Identifiants incorrects.',
    'auth/user-not-found': 'Aucun compte trouvé avec cet email.',
    'auth/network-request-failed': 'Problème de connexion réseau. Vérifiez votre Internet.',
    'auth/too-many-requests': 'Trop de tentatives. Réessayez plus tard.',
    'auth/operation-not-allowed': 'Ce mode d’inscription n’est pas activé.',
  };

  return map[errorCode] || "Une erreur inattendue s’est produite. Veuillez réessayer.";
};

export default function SignupPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState<'candidate' | 'recruiter' >('candidate');
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const router = useRouter();
  const { showAlert } = useAlert();

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email || !password || !role || !acceptTerms) {
      setError(
        !acceptTerms
          ? 'Vous devez accepter les conditions d’utilisation.'
          : 'Veuillez remplir tous les champs obligatoires et sélectionner un rôle.'
      );
      showAlert(
        !acceptTerms
          ? 'Vous devez accepter les conditions d’utilisation.'
          : 'Veuillez remplir tous les champs obligatoires et sélectionner un rôle.',
        'error'
      );
      return;
    }

    if (password !== confirmPassword) {
      setError('Les mots de passe ne correspondent pas.');
      showAlert('Les mots de passe ne correspondent pas.', 'error');
      return;
    }

    setLoading(true);

    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // Enregistrement du rôle dans Firestore
      await setDoc(doc(db, 'users', user.uid), {
        email,
        role,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        isActive: true,
      });
      // Envoi de l'email de vérification
      await sendEmailVerification(user);

      // Connexion automatique avec l'utilitaire login
            const res = await signIn('credentials', {
              redirect: false,
              email,
              password,
            });
      await signInWithEmailAndPassword(auth,email,password)

      showAlert('Compte créé ! Veuillez vérifier votre email.', 'success');
      router.push('/auth/signup/verify-email');
    } catch (err: any) {
     const code = err.code || '';
      const friendly = getFriendlyErrorMessage(code);
      setError(friendly);
      showAlert(friendly, 'error');

    } finally {
      setLoading(false);
    }
  };

  const tabVariants = {
    active: { scale: 1.05, color: '#1E3A8A', transition: { duration: 0.3 } },
    inactive: { scale: 1, color: '#6B7280', transition: { duration: 0.3 } },
  };
  const underlineVariants = {
    active: { width: '100%', opacity: 1, transition: { duration: 0.4 } },
    inactive: { width: '0%', opacity: 0, transition: { duration: 0.4 } },
  };
  const formVariants = {
    enter: { opacity: 0, x: 20 },
    center: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: -20 },
  };

  return (
    <section className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center py-8 px-4 sm:px-6 lg:px-8">
      <motion.div
        initial={{ opacity: 0, y: 50 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="bg-white/90 backdrop-blur-md rounded-lg shadow-xl p-6 sm:p-8 w-full max-w-md sm:max-w-lg"
      >
        <div className="flex justify-center mb-6">
          <Image
            src="/logo.png"
            alt="Jobstagesetudiant"
            width={200}
            height={100}
            className="object-contain w-40 sm:w-48 md:w-56"
            priority
          />
        </div>

        <h2 className="text-xl sm:text-2xl font-bold text-center text-gray-800 mb-6">
          Inscription à Jobstagesetudiant
        </h2>

        <div className="flex justify-center gap-4 sm:gap-6 mb-6">
          {['candidate', 'recruiter'].map((r) => (
            <motion.div
              key={r}
              variants={tabVariants}
              animate={role === r ? 'active' : 'inactive'}
              onClick={() => setRole(r as 'candidate' | 'recruiter')}
              className="relative text-center text-sm sm:text-base font-medium cursor-pointer px-3 py-2"
            >
              {r === 'candidate' ? 'Recherche d’un job' : 'Recruter'}
              <motion.div
                variants={underlineVariants}
                animate={role === r ? 'active' : 'inactive'}
                className="absolute bottom-0 left-0 h-0.5 bg-blue-600"
              />
            </motion.div>
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.form
            variants={formVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.3 }}
            onSubmit={handleSignup}
            className="space-y-4"
          >
            <div>
              <label className="block text-sm font-medium text-gray-700">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 text-sm sm:text-base"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Mot de passe</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 text-sm sm:text-base"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Confirmer le mot de passe</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 text-sm sm:text-base"
                required
              />
            </div>
            <div className="flex items-center">
              <input
                type="checkbox"
                id="terms"
                checked={acceptTerms}
                onChange={(e) => setAcceptTerms(e.target.checked)}
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                required
              />
              <label htmlFor="terms" className="ml-2 text-sm text-gray-600">
                J’accepte les{' '}
                <Link href="/terms" className="text-blue-500 hover:underline">
                  conditions d’utilisation
                </Link>{' '}
                de Jobstagesetudiant
              </label>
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
              disabled={loading || !role || !acceptTerms}
              whileHover={{ scale: 1.05, boxShadow: '0 4px 12px rgba(0, 0, 0, 0.2)' }}
              whileTap={{ scale: 0.95 }}
              className="w-full bg-blue-600 text-white py-2 rounded-md hover:bg-blue-700 disabled:bg-blue-400 text-sm sm:text-base"
            >
              {loading ? 'Inscription...' : 'S’inscrire'}
            </motion.button>
          </motion.form>
        </AnimatePresence>

        <p className="mt-4 text-center text-sm text-gray-600">
          Déjà un compte ?{' '}
          <Link href="/auth/login" className="text-blue-500 hover:underline">
            Se connecter
          </Link>
        </p>
      </motion.div>
    </section>
  );
}