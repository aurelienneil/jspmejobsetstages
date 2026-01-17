'use client';

import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { FaBriefcase, FaBullhorn, FaBook, FaBuilding, FaChartLine, FaVideo, FaTrophy, FaComments, FaUsers, FaLightbulb } from 'react-icons/fa';
import SidebarProfile from './SideBarprofile';

export default function ServicesSection() {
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

  const services = [
    {
      title: "Offres de stages, de jobs, de bénévolats",
      description: "Trouvez des opportunités adaptées aux étudiants : stages, petits boulots, jobs saisonniers ou bénévolats dans divers secteurs.",
      icon: <FaBriefcase className="w-8 h-8 text-blue-600" />,
      delay: 0.1,
    },
    {
      title: "Actualités conférences",
      description: "Restez informé des événements, conférences et actualités pour booster votre réseau et vos connaissances.",
      icon: <FaBullhorn className="w-8 h-8 text-blue-600" />,
      delay: 0.2,
    },
    {
      title: "Thèmes de stages et encadrements",
      description: "Accédez à des ressources pour choisir vos thèmes de stage et bénéficier d’un encadrement personnalisé.",
      icon: <FaBook className="w-8 h-8 text-blue-600" />,
      delay: 0.3,
    },
    {
      title: "Visites d’entreprise et tourisme",
      description: "Participez à des visites d’entreprises ou des activités touristiques pour enrichir votre expérience professionnelle.",
      icon: <FaBuilding className="w-8 h-8 text-blue-600" />,
      delay: 0.4,
    },
    {
      title: "Orientation - Bilan des compétences et tests",
      description: "Bénéficiez d’un accompagnement pour évaluer vos compétences et définir votre projet professionnel.",
      icon: <FaChartLine className="w-8 h-8 text-blue-600" />,
      delay: 0.5,
    },
    {
      title: "Vidéos et citations inspirantes – Formations et coachings",
      description: "Inspirez-vous avec des vidéos, citations motivantes et accédez à des formations et coachings personnalisés.",
      icon: <FaVideo className="w-8 h-8 text-blue-600" />,
      delay: 0.6,
    },
    {
      title: "Réalisations et innovations",
      description: "Découvrez des projets innovants et mettez en avant vos propres réalisations pour vous démarquer.",
      icon: <FaLightbulb className="w-8 h-8 text-blue-600" />,
      delay: 0.7,
    },
    {
      title: "Succès stories",
      description: "Lisez les histoires de réussite d’autres étudiants et recruteurs pour vous motiver dans votre parcours.",
      icon: <FaTrophy className="w-8 h-8 text-blue-600" />,
      delay: 0.8,
    },
    {
      title: "Témoignages espace perso",
      description: "Partagez et consultez des témoignages dans votre espace personnel pour inspirer et être inspiré.",
      icon: <FaComments className="w-8 h-8 text-blue-600" />,
      delay: 0.9,
    },
    {
      title: "Blog forum",
      description: "Participez à des discussions, partagez vos idées et restez connecté via notre blog et forum interactif.",
      icon: <FaUsers className="w-8 h-8 text-blue-600" />,
      delay: 1.0,
    },
    {
      title: "Clubs, associations et instituts partenaires",
      description: "Rejoignez des clubs et associations partenaires pour élargir votre réseau et vos opportunités.",
      icon: <FaUsers className="w-8 h-8 text-blue-600" />,
      delay: 1.1,
    },
    {
      title: "Boîte à idées",
      description: "Proposez vos idées innovantes pour améliorer la plateforme et contribuer à son développement.",
      icon: <FaLightbulb className="w-8 h-8 text-blue-600" />,
      delay: 1.2,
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
    <section className="py-12 bg-gradient-to-br from-blue-50 to-indigo-100 relative overflow-hidden">
      <motion.div
        className="absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(255,255,255,0.2),_transparent)]"
        style={{
          backgroundImage: `url('/images/watermark.png')`, // Remplacez par une image de filigrane hébergée (ex. Firebase Storage)
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          opacity: 0.1,
        }}
        initial={{ opacity: 0, scale: 1.2 }}
        animate={{ opacity: 0.1, scale: 1 }}
        transition={{ duration: 1.2 }}
      />
      <div className="container mx-auto px-4 relative z-10">
        {/* Titre principal */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-12"
        >
          <h1 className="text-3xl md:text-4xl font-bold text-blue-900 mb-4">
            Bénéficier d’autres services pour votre réussite
          </h1>
        </motion.div>

        {/* Cartes des services */}
<div className="flex flex-col-reverse sm:flex-row gap-6">
  {/* Section services */}
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 flex-1">
    {services.map((service, index) => (
      <motion.div
        key={index}
        custom={index}
        variants={cardVariants as any}
        initial="hidden"
        whileInView="visible"
        whileHover="hover"
        className="bg-white/90 backdrop-blur-md rounded-lg shadow-lg overflow-hidden border border-gray-100"
        viewport={{ once: true }}
      >
        <div className="p-4 flex items-start gap-4">
          {service.icon}
          <div>
            <h3 className="text-lg font-semibold text-blue-700">{service.title}</h3>
            <p className="text-gray-600 text-sm leading-tight mt-1">{service.description}</p>
          </div>
        </div>
      </motion.div>
    ))}
  </div>

  {/* Sidebar */}
  <div className="sm:w-1/3 w-full">
    <SidebarProfile />
  </div>
</div>

      </div>
    </section>
  );
}