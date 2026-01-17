"use client";

import Link from 'next/link';
import { motion } from 'framer-motion';

interface ButtonProps {
  href: string;
  children: React.ReactNode;
  variant?: 'primary' | 'secondary';
}

export default function Button({ href, children, variant = 'primary' }: ButtonProps) {
  const baseStyles = 'px-6 py-3 rounded-md font-semibold text-lg transition-colors';
  const variantStyles =
    variant === 'primary'
      ? 'bg-white text-blue-600 hover:bg-gray-100'
      : 'bg-blue-500 text-white hover:bg-blue-400';

  return (
    <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
      <Link href={href} className={`${baseStyles} ${variantStyles}`}>
        {children}
      </Link>
    </motion.div>
  );
}