'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import Image from 'next/image';
import Link from 'next/link';
import { signIn } from 'next-auth/react';
import { useAlert } from '@/presentation/components/AlertProvider';
import { useRouter } from 'next/navigation';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '@/infrastructure/firebase/config';
import { loginWithCustomUser } from '@/app/lib/loginCustumUser';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { showAlert } = useAlert();
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const cred= await signInWithEmailAndPassword(auth, email, password)
      const res=await loginWithCustomUser(cred.user)
      console.log(res)
      if (!res) {

          setError('verifiez vos informations et réessayez')
        showAlert(error || 'verifiez vos informations et réessayez', 'error');
      } else {
        showAlert('Connexion réussie !', 'success');
        router.push('/');
      }
    } catch (err: any) {
      setError('Une erreur inattendue est survenue.');
      showAlert('Une erreur inattendue est survenue.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center py-8 px-4 sm:px-6 lg:px-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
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
          Connexion à Jobstagesetudiant
        </h2>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700">
              Email
            </label>
            <input
              type="email"
              id="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 text-sm sm:text-base"
              required
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-700">
              Mot de passe
            </label>
            <input
              type="password"
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 text-sm sm:text-base"
              required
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
            disabled={loading}
            whileHover={{ scale: 1.05, boxShadow: '0 4px 12px rgba(0, 0, 0, 0.2)' }}
            whileTap={{ scale: 0.95 }}
            className="w-full bg-blue-600 text-white py-2 rounded-md hover:bg-blue-700 disabled:bg-blue-400 text-sm sm:text-base"
          >
            {loading ? 'Connexion...' : 'Se connecter'}
          </motion.button>
        </form>

        <p className="mt-4 text-center text-sm text-gray-600">
          <Link href="/auth/reset-password" className="text-blue-500 hover:underline">
            Mot de passe oublié ?
          </Link>
        </p>

        <p className="mt-2 text-center text-sm text-gray-600">
          Pas de compte ?{' '}
          <Link href="/auth/signup" className="text-blue-500 hover:underline">
            S'inscrire
          </Link>
        </p>
      </motion.div>
    </section>
  );
}