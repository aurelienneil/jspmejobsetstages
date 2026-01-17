

import { motion } from 'framer-motion';
import { FaUserPlus } from 'react-icons/fa';

interface FollowersSectionProps {
  followers: string[];
}

export default function FollowersSection({ followers }: FollowersSectionProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="bg-white rounded-md shadow-md p-4 mb-6"
    >
      <h3 className="text-sm font-medium text-gray-800 mb-4 flex items-center gap-2">
        <FaUserPlus /> Suiveurs ({followers.length})
      </h3>
      <ul className="space-y-2">
        {followers.map((followerId) => (
          <li key={followerId} className="text-sm text-gray-600">
            Utilisateur ID: {followerId}
          </li>
        ))}
      </ul>
    </motion.div>
  );
}