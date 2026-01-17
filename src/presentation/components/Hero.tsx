"use client";

import { motion } from 'framer-motion';
import Button from './Button'
import { useSession } from 'next-auth/react';
import { useEffect, useState } from 'react';

export default function Hero() {
  const [loading,setLoading]=useState(false)
  const {data:session,status}=useSession();
  const fecthprofile=()=>{
    if (status === 'loading') return; // Attend la session
    setLoading(true);
  }
  useEffect(()=>{
    fecthprofile()
  })
  if (!loading) {
    return    (<section className="min-h-screen bg-white flex items-center justify-center pt-[64px]">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full"
        />
      </section>)
  }
  return (
    <motion.section
      initial={{ opacity: 0, y: -50 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="py-16 text-center bg-blue-600 text-white"
    >
      <h1 className="text-4xl md:text-5xl font-bold mt-10 mb-4">
        Trouvez votre job étudiant avec Jobstagesetudiant
      </h1>
      <p className="text-lg md:text-xl mb-6 max-w-2xl mx-auto">
        Jobs de vacances, stages, CDI... pour étudiants, chômeurs et jeunes actifs.
      </p>
      <div className="flex justify-center gap-4">
        {
          !session&&(
<>
        <Button href="/auth/login" variant="primary">
          Connexion
        </Button>
        <Button href="/auth/signup" variant="secondary">
          Inscription
        </Button>
</>

          )
        }
      </div>
    </motion.section>
  );
}