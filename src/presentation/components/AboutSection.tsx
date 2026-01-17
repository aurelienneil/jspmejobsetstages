'use client';

import { motion } from 'framer-motion';
import Image from 'next/image';
import { useEffect, useState } from 'react';

export default function AboutSection() {
  const [isMobile, setIsMobile] = useState(false);

  // Hook pour détecter la taille de l'écran
  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768); // Mobile si largeur < 768px
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Texte de bienvenu et descriptions intégrées
  const welcomeText = "Bienvenu sur Job et stage pour Etudiant\n\nJSE propose des offres d'emplois pour les étudiants qui veulent trouver un job : jobs étudiant, petits boulots, stages, jobs de vacances, bénévolats et emplois saisonniers dans différents secteurs tel que le télémarketing, le baby-sitting, le street marketing, les chantiers de construction, le garage, l’éducation etc... Faites-vous embaucher dès demain !";

  const features = [
    {
      title: "Des jobs dans votre ville",
      description: "Les jobs et stages sont offerts dans tout le Cameroun, dans les grandes villes étudiantes (Yaoundé, Douala, Dschang, Ngaoundéré, Maroua, …etc) et même les services de bénévolat. Enfin, il y a aussi des offres à la campagne, tels que pour l’agriculture, la pêche, l’automobile, le commerce, l’éducation,..",
      image: "/images/imageafrique.png",
      delay: 0.1,
    },
    {
      title: "Stages, bénévolats et jobs étudiant",
      description: "Vous êtes à la recherche d’un travail de bénévole, d’un petit boulot, d'un job ou d’un stage de vacance, d'un job saisonnier ou même de votre premier emploi? JSE vous propose tous types de jobs: en pointage, en bénévolat, en CDD ou CDI. Les jobs que nous proposons incluent des jobs dans la vente, la restauration (serveur), le télémarketing, l'animation... mais aussi des jobs de vacances, des jobs de secrétariat, des missions d'hôtesses ou des travaux agricoles. Enfin, JSE offre des jobs en alternance..",
      image: "/images/imagejob.png",
      delay: 0.2,
    },
    {
      title: "Faites vos recherches",
      description: "Consultez dès maintenant la liste des jobs et stages étudiants que nous proposons. Si vous souhaitez recevoir les offres d'emploi étudiant qui vous correspondent par email, inscrivez vous en quelques clics et décrochez votre premier emploi à temps partiel pour financer vos études. Tous les matins, vous recevrez la liste des offres d'emploi étudiant proposés la veille par des recruteurs. Nous proposons aussi des conseils pour rédiger votre CV et lettre de motivation, des informations sur la vie étudiante et des fiches emplois sur les entreprises qui recrutent.",
      image: "/images/imageloupe.png",
      delay: 0.3,
    },
  ];

  // Variants pour animation
  const cardVariants = {
    hidden: {
      opacity: 0,
      x: isMobile ? 0 : -100, // Gauche -> droite (desktop)
      y: isMobile ? 100 : 0, // Bas -> haut (mobile)
    },
    visible: (i: number) => ({
      opacity: 1,
      x: 0,
      y: 0,
      transition: {
        duration: 0.6,
        delay: i * 0.2,
        ease: "easeOut",
      },
    }),
    hover: {
      scale: 1.03,
      y: -8,
      rotateY: 5,
      transition: { duration: 0.3 },
    },
  };

  return (
    <section className="py-12 pt-10 bg-gradient-to-br from-blue-50 to-indigo-100 relative overflow-hidden">
      <motion.div
        className="absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(255,255,255,0.2),_transparent)]"
        initial={{ opacity: 0, scale: 1.2 }}
        animate={{ opacity: 0.5, scale: 1 }}
        transition={{ duration: 1.2 }}
      />
      <div className="container mx-auto px-4 relative z-10">
        {/* Bienvenu */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-8 max-w-4xl mx-auto"
        >
          <h1 className="text-3xl font-bold text-gray-800 mb-4">
            Bienvenu sur Job et stage pour Etudiant
          </h1>
          <p className="text-lg text-gray-600 leading-relaxed whitespace-pre-line">
            {welcomeText}
          </p>
        </motion.div>

        {/* Illustration SVG */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          whileInView={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7 }}
          className="flex w-full  mb-8"
          viewport={{ once: true }}
        >
  
        </motion.div>

        {/* Cartes */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {features.map((feature, index) => (
            <motion.div
              key={index}
              custom={index}
              variants={cardVariants as unknown as any}
              initial="hidden"
              whileInView="visible"
              whileHover="hover"
              className="bg-white/90 backdrop-blur-md rounded-lg shadow-lg overflow-hidden border border-gray-100"
              viewport={{ once: true }}
            >
              <div className="relative h-40 w-full overflow-hidden">
                <Image
                  src={feature.image}
                  alt={feature.title}
                  fill
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                  className="object-cover transition-transform duration-500 hover:scale-105"
                />
                <motion.div
                  className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent backdrop-blur-[2px]"
                  initial={{ opacity: 0 }}
                  whileHover={{ opacity: 0.7 }}
                  transition={{ duration: 0.3 }}
                />
              </div>
              <div className="p-4">
                <h3 className="text-lg font-semibold text-blue-700">{feature.title}</h3>
                <p className="text-gray-600 text-sm leading-tight mt-1 whitespace-pre-line">
                  {feature.description}
                </p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}