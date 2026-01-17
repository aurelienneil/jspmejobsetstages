"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { useState } from "react";

interface JobPromoCardProps {
  title: string;
  subtitle?: string;
  link: string;
}

export const JobPromoCard: React.FC<JobPromoCardProps> = ({ title, subtitle, link }) => {
  const [hovered, setHovered] = useState(false);

  return (
    <Link href={link} className="group perspective">
      <motion.div
        className="relative w-80 h-48 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-xl shadow-2xl cursor-pointer flex flex-col justify-center items-center text-white"
        onHoverStart={() => setHovered(true)}
        onHoverEnd={() => setHovered(false)}
        animate={{
          rotateY: hovered ? 15 : 0,
          rotateX: hovered ? -5 : 0,
          scale: hovered ? 1.05 : 1,
        }}
        transition={{ type: "spring", stiffness: 200, damping: 15 }}
        style={{ transformStyle: "preserve-3d" }}
      >
        <h2 className="text-2xl font-bold">{title}</h2>
        {subtitle && <p className="mt-2 text-sm">{subtitle}</p>}

        {/* Call to action */}
        <motion.div
          className="absolute bottom-4 px-6 py-2 bg-white/20 rounded-full backdrop-blur-md text-sm font-semibold text-white"
          whileHover={{ scale: 1.1, backgroundColor: "rgba(255,255,255,0.3)" }}
        >
          Découvrir
        </motion.div>
      </motion.div>
    </Link>
  );
};
