import { motion } from 'framer-motion';
import { FaEnvelope, FaLock, FaBriefcase } from 'react-icons/fa';
import { Conversation } from '@/domain/entities/User';
import { useSession } from 'next-auth/react';

interface ConversationListProps {
  conversations: Conversation[];
  onSelect: (conv: Conversation) => void;
  onBlockUser: (blockedUserId: string) => void;
}

export default function ConversationList({ conversations, onSelect, onBlockUser }: ConversationListProps) {
  const { data: session } = useSession();
  const userId = (session?.user as any).id;

  return (
    <motion.ul className="space-y-4">
      {conversations.map((conv) => {
        const recipientId = conv.participants.find(id => id !== userId);
        if (!recipientId) return null;

        return (
          <motion.li
            key={conv.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="p-4 rounded-md shadow-sm border border-gray-200 bg-white"
          >
            <button onClick={() => onSelect(conv)} className="w-full text-left">
              <p className="text-sm font-medium text-gray-800 flex items-center gap-2">
                <FaEnvelope /> Conversation avec {recipientId}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Dernier message : {new Date(conv.lastMessageAt.getTime()).toLocaleString('fr-FR')}
              </p>
              {conv.relatedJob && (
                <p className="text-xs text-blue-600 mt-1 flex items-center gap-1">
                  <FaBriefcase /> Lié à l'offre : {conv.relatedJob.title}
                </p>
              )}
            </button>
            <button
              onClick={() => onBlockUser(recipientId)}
              className="mt-2 text-red-600 text-xs hover:text-red-800"
            >
              <FaLock /> Bloquer
            </button>
          </motion.li>
        );
      })}
    </motion.ul>
  );
}