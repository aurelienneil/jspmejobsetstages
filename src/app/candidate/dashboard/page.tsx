'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { FaBriefcase, FaTasks, FaCheckCircle } from 'react-icons/fa';
import ApplicationsTab from '@/presentation/components/candidate/ApplicationsTab';
import JobsInProgressTab from '@/presentation/components/candidate/JobsInProgressTab';
import CompletedJobsTab from '@/presentation/components/candidate/completedJobsTab';

export default function CandidateDashboardPage() {
  const [activeTab, setActiveTab] = useState<'applications' | 'inProgress' | 'completed'>(
    'applications'
  );

  const tabs = [
    { key: 'applications', label: 'Mes candidatures', icon: <FaBriefcase size={16} /> },
    { key: 'inProgress', label: 'En cours', icon: <FaTasks size={16} /> },
    { key: 'completed', label: 'Terminés', icon: <FaCheckCircle size={16} /> },
  ];

  return (
    <section className="min-h-screen bg-white font-sans">
      <div className="max-w-5xl mx-auto p-4 lg:p-6 overflow-scroll">
        {/* Titre */}
        <h1 className="text-xl font-bold text-blue-900 mb-6 flex items-center gap-2">
          <FaBriefcase className="w-6 h-6" />
          Mon espace candidat
        </h1>

        {/* Tabs */}
        <div className="flex gap-6 border-b mb-6">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              className={`flex items-center gap-2 pb-2 font-medium transition ${
                activeTab === tab.key
                  ? 'border-b-2 border-blue-600 text-blue-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>

        {/* Contenu dynamique */}
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          {activeTab === 'applications' && <ApplicationsTab />}
          {activeTab === 'inProgress' && <JobsInProgressTab />}
          {activeTab === 'completed' && <CompletedJobsTab />}
        </motion.div>
      </div>
    </section>
  );
}
