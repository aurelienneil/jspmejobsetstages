import { motion } from "framer-motion";
import { FaGlobe } from "react-icons/fa";

interface Settings {
  theme: 'light' | 'dark';
  language: 'fr' | 'en';
  notifications: {
    email: boolean;
    push: boolean;
    messaging: 'all' | 'recruiters' | 'none';
  };
}



export const InterfaceSettings = ({ settings, updateSettings }: { settings: Settings; updateSettings: (newSettings: Partial<Settings>) => void }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="bg-white rounded-md shadow-lg p-2 mb-2"
    >
      <h3 className="text-lg font-semibold text-blue-900 flex items-center gap-2 mb-1">
        <FaGlobe /> Paramètres de l’interface
      </h3>
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Thème</label>
          <select
            value={settings.theme}
            onChange={(e) => updateSettings({ theme: e.target.value as 'light' | 'dark' })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="light">Clair</option>
            <option value="dark">Sombre</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Langue</label>
          <select
            value={settings.language}
            onChange={(e) => updateSettings({ language: e.target.value as 'fr' | 'en' })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="fr">Français</option>
            <option value="en">English</option>
          </select>
        </div>
      </div>
    </motion.div>
  );
};