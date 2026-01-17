"use client";

import { motion } from 'framer-motion';
import Link from 'next/link';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { Job } from '../domain/entities/Job';
import Hero from '../presentation/components/Hero';
import { db } from '../infrastructure/firebase/config';
import JobCard from '../presentation/components/JobCard';
import { getMockJobs } from '@/domain/mocks/mockjobs';
import AboutSection from '../presentation/components/AboutSection';
import ServicesSection from '@/presentation/components/servicesSection';
import { AdvancedTutorial } from '@/presentation/components/didacticiel';
import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';


export default  function Home() {
  // Récupérer 3 offres actives avec query
  const { data: session, status } = useSession();

  const jobsQuery = query(collection(db, 'jobs'), where('status', '==', 'active'));
  const jobsSnapshot =  getDocs(jobsQuery);
  const [jobs,setJobs]=useState<Job[]>()
  useEffect(()=>{
    const  fecthjobs=async ()=>{
      const job=await (await getMockJobs()).slice(0,3)
      setJobs(job)
    }
    fecthjobs()
  })
  /* jobsSnapshot.docs
    .map(doc => ({
      id: doc.id,
      title: doc.data().title ?? '',
      description: doc.data().description ?? '',
      requirements: doc.data().requirements ?? '',
      responsibilities: doc.data().responsibilities ?? [],
      jobType: doc.data().jobType ?? 'part-time',
      salary: doc.data().salary ?? null,
      salaryType: doc.data().salaryType ?? 'none',
      location: doc.data().location ?? { city: '', neighborhood: '', remote: false },
      duration: doc.data().duration,
      applicationDeadline: doc.data().applicationDeadline
        ? new Date(doc.data().applicationDeadline)
        : undefined,
      recruiterId: doc.data().recruiterId ?? '',
      companyId: doc.data().companyId,
      status: doc.data().status ?? 'active',
      views: doc.data().views ?? 0,
      createdAt: new Date(doc.data().createdAt ?? Date.now()),
      updatedAt: new Date(doc.data().updatedAt ?? Date.now()),
    } as Job))
    .slice(0, 3);*/
console.log(session?.user)
  return (
    <div className="min-h-screen bg-gray-50">
      <AdvancedTutorial
        steps={[
          {
            title: "Bienvenue !",
            description: "Découvrez comment utiliser notre plateforme pour trouver votre prochain emploi.",
            media: (
              <video autoPlay  loop className="rounded-xl h-90 w-full">
                <source src="https://youtu.be/5XqXUBpmukY" type="video/mp4" />
              </video>
            ),
          },
          {
            title: "Recherchez les offres",
            description: "tapez, et trouvez exactement ce que vous recherchez.",
            media: <img src="/images/imageillustration.jpeg" alt="Offres d'emploi" className="rounded-xl w-full" />,
          },
          {
            title: "Profitez des astuces",
            description: "completer son profil au maximum par exemple",
            media: <img src="/gifs/tutorial_animation.gif" alt="Astuce" className="rounded-xl w-full" />,
          },
          {
            title: "",
            media: (
  <div className="w-full relative rounded-2xl overflow-hidden shadow-lg bg-gray-50 p-8 h-100 flex flex-col items-center justify-center">
    {/* Illustration finale sobre */}
    <img
      src="/logo.png"
      alt="Tutoriel terminé"
      className="w-2/3 mb-6 rounded-lg shadow-md animate-fadeInUp"
    />

    {/* Titre principal */}
    <h3 className="text-3xl font-semibold text-gray-800 mb-3 text-center animate-fadeInUp delay-100">
      Tout est prêt !
    </h3>

    {/* Description */}
    <p className="text-gray-600 text-lg mb-4 text-center animate-fadeInUp delay-200">
      Vous pouvez recommencer le tutoriel à tout moment via l'icône 🎓 en bas à droite.
    </p>

  </div>
)

          },
        ]}
      />
      {/* Hero Section */}
      <Hero />

      {/* Offres Récentes */}
      <section className="container mx-auto py-12 px-4">
        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="text-2xl font-semibold mb-6 text-center"
        >
          Offres récentes
        </motion.h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {jobs?.map(job => (
            <JobCard key={job.id} job={job} />
          ))}
        </div>
        <div className="text-center mt-8">
          <Link href="/jobs" className="text-blue-500 hover:underline text-lg">
            Voir toutes les offres

          </Link>
        </div>
      </section>
      {/*SECTION ABOUT */}
      <AboutSection/>
      <ServicesSection/>
    </div>
  );
}