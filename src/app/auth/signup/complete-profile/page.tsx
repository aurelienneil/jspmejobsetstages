'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';
import Link from 'next/link';
import PersonalInfoForm from './components/PersonalInfoForm';
import InterestsForm from './components/InterestsForm';
import EducationInfoForm from './components/EducationInfoForm';
import { useSession } from 'next-auth/react';

export default function CompleteProfilePage() {
    const{data:session,status}=useSession()
  const [step, setStep] = useState(1); // 1: Infos personnelles, 2: Centres d'intérêt, 3: Éducation
  
  // Charger le rôle depuis Firestore
  const role = (session?.user as any).role;
  useEffect(() => {
      const fetchRole = async () => {
        if (status=="loading") {
            return
        }
    };
    fetchRole();
  }, []);

  return (
    <section className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-8 px-4 sm:px-6 lg:px-8">
      <motion.div
        initial={{ opacity: 0, y: 50 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="bg-white/90 backdrop-blur-md rounded-lg shadow-xl p-6 sm:p-8 mx-4 sm:mx-6 lg:mx-8 w-full"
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
          Complétez votre profil
        </h2>

        {/* Barre de progression */}
        <div className="flex justify-between mb-6">
          <div className={`w-1/3 h-2 rounded-full ${step >= 1 ? 'bg-blue-600' : 'bg-gray-300'}`} />
          <div className={`w-1/3 h-2 rounded-full ${step >= 2 ? 'bg-blue-600' : 'bg-gray-300'}`} />
          <div className={`w-1/3 h-2 rounded-full ${step >= 3 ? 'bg-blue-600' : 'bg-gray-300'}`} />
        </div>

        <AnimatePresence mode="wait">
          {step === 1 ? (
            <PersonalInfoForm key="personal-info" role={role} setStep={setStep} />
          ) : step === 2 ? (
            <InterestsForm key="interests" role={role} setStep={setStep} />
          ) : (
            <EducationInfoForm key="education" role={role} />
          )}
        </AnimatePresence>

        <p className="mt-4 text-center text-sm text-gray-600">
          Retourner à la connexion ?{' '}
          <Link href="/auth/login" className="text-blue-500 hover:underline">
            Se connecter
          </Link>
        </p>
      </motion.div>
    </section>
  );
}