import { motion } from "framer-motion";
import { FaBell } from "react-icons/fa";

interface Settings {
  theme: 'light' | 'dark';
  language: 'fr' | 'en';
  notifications: {
    email: boolean;
    push: boolean;
    messaging: 'all' | 'recruiters' | 'none';
  };
}


export const NotificationSettings = ({ settings, updateSettings }: { settings: Settings; updateSettings: (newSettings: Partial<Settings>) => void }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.4 }}
      className="bg-white rounded-md shadow-lg p-1"
    >
      <h3 className="text-lg font-semibold text-blue-900 flex items-center gap-2 mb-2">
        <FaBell /> Notifications et messagerie
      </h3>
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={settings.notifications.email}
            onChange={(e) => updateSettings({ notifications: { ...settings.notifications, email: e.target.checked } })}
            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
          />
          <label className="text-sm text-gray-700">Recevoir des notifications par email</label>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={settings.notifications.push}
            onChange={(e) => updateSettings({ notifications: { ...settings.notifications, push: e.target.checked } })}
            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
          />
          <label className="text-sm text-gray-700">Recevoir des notifications push</label>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Messages autorisés</label>
          <select
            value={settings.notifications.messaging}
            onChange={(e) => updateSettings({ notifications: { ...settings.notifications, messaging: e.target.value as 'all' | 'recruiters' | 'none' } })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="all">Tout le monde</option>
            <option value="recruiters">Recruteurs uniquement</option>
            <option value="none">Personne</option>
          </select>
        </div>
      </div>
    </motion.div>
  );
};