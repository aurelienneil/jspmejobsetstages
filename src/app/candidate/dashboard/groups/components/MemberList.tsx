import { GroupRole } from "@/domain/entities/User";
import { motion } from "framer-motion";
import { FaUser } from "react-icons/fa";
// Interface pour les membres affichés
interface Member {
  id: string;
  firstName: string;
  lastName: string;
  role: GroupRole;
}
export const MemberList = ({ members, groupId, onMessage }: { members: Member[]; groupId: string; onMessage: (memberId: string) => void }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="bg-white rounded-md shadow-md p-4 max-h-96 overflow-y-auto"
    >
      <h3 className="text-sm font-medium text-gray-800 mb-4">Membres du groupe</h3>
      <ul className="space-y-2">
        {members.map((member) => (
          <motion.li
            key={member.id}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.2 }}
            className="flex items-center justify-between p-2 border-b border-gray-200"
          >
            <div className="flex items-center gap-2">
              <FaUser className="w-5 h-5 text-gray-500" />
              <span className="text-sm text-gray-800">{member.firstName} {member.lastName} ({member.role})</span>
            </div>
            <button
              onClick={() => onMessage(member.id)}
              className="px-2 py-1 bg-blue-600 text-white text-xs rounded-md hover:bg-blue-700"
            >
              Message
            </button>
          </motion.li>
        ))}
      </ul>
    </motion.div>
  );
};
