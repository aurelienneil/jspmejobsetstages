import { motion } from 'framer-motion';
import { FaShareAlt } from 'react-icons/fa';
import { Group, GroupRole } from '@/domain/entities/User';

interface GroupCardProps {
  group: Group;
  isJoined: boolean;
  userRole: GroupRole;
  onJoin?: () => void;
  onSelect?: () => void;
  onShare?: () => void;
  onViewMembers?: () => void;
  onBlockGroup?: () => void;
}

export default function GroupCard({ group, isJoined, userRole, onJoin, onSelect, onShare, onViewMembers, onBlockGroup }: GroupCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3 }}
      className="bg-white rounded-md shadow-md p-4 mb-4"
    >
      <h3 className="text-sm font-medium text-gray-800">{group.name}</h3>
      <p className="text-xs text-gray-600 truncate">{group.description}</p>
      <p className="text-xs text-gray-500 mt-2">{group.members.length} membres</p>
      <div className="mt-2 flex gap-2">
        {onSelect && (
          <button
            onClick={onSelect}
            className="px-3 py-1 bg-blue-600 text-white text-xs rounded-md hover:bg-blue-700"
          >
            Ouvrir le chat
          </button>
        )}
        {onViewMembers && (
          <button
            onClick={onViewMembers}
            className="px-3 py-1 bg-indigo-600 text-white text-xs rounded-md hover:bg-indigo-700"
          >
            Voir les membres
          </button>
        )}
        {!isJoined && onJoin && (
          <button
            onClick={onJoin}
            className="px-3 py-1 bg-green-600 text-white text-xs rounded-md hover:bg-green-700"
          >
            Rejoindre
          </button>
        )}
        {onShare && (
          <button
            onClick={onShare}
            className="px-3 py-1 bg-gray-600 text-white text-xs rounded-md hover:bg-gray-700"
          >
            <FaShareAlt className="inline w-4 h-4" />
          </button>
        )}
        {onBlockGroup && (
          <button
            onClick={onBlockGroup}
            className="px-3 py-1 bg-red-600 text-white text-xs rounded-md hover:bg-red-700"
          >
            Bloquer le groupe
          </button>
        )}
      </div>
    </motion.div>
  );
}