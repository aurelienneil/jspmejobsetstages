'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Loader2 } from 'lucide-react';

/**
 * Loader.tsx
 * Petit composant animé qui affiche un spinner + texte.
 */
export default function Loader({
  message = 'Envoi en cours...',
}: {
  message?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex flex-col items-center justify-center py-12"
    >
      <Loader2 className="w-10 h-10 text-blue-600 animate-spin mb-3" />
      <p className="text-gray-600 font-medium">{message}</p>
    </motion.div>
  );
}
