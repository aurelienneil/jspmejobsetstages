"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { FaBriefcase, FaClipboardList, FaSuitcase, FaTasks } from "react-icons/fa";
import TestDashboard from "./components/testDashboard";

// Import de la page intermédiaire du test
export default function ProfilEmploi() {
  const [activeTab, setActiveTab] = useState("stages");

  const tabs = [
    { key: "stagesjobs", label: "Mes Stages et jobs", icon: <FaBriefcase size={18} /> },
    { key: "test", label: "Test d’intelligences", icon: <FaClipboardList size={18} /> },
  ];

  return (
    <div className="p-6 max-w-6xl mx-auto">
      {/* Titre */}
      <h1 className="text-3xl font-bold mb-6">Mon Profil d’Emploi</h1>

      {/* Tabs */}
      <div className="flex gap-4 border-b mb-6 overflow-x-auto">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-2 px-4 py-2 font-medium border-b-2 transition ${
              activeTab === tab.key
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-gray-600 hover:text-gray-800"
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {/* Contenu avec animation */}
      <motion.div
        key={activeTab}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        {activeTab === "stagesjobs" && (
          <div className="p-6 bg-white rounded-xl shadow">
            <h2 className="text-xl font-semibold mb-4">Mes Stages</h2>
            <p className="text-gray-600">
              Retrouvez ici vos stages passés, en cours et à venir.
            </p>
          </div>
        )}


        {activeTab === "test" && (
          <div className="p-6 bg-white rounded-xl shadow">
            <TestDashboard />
          </div>
        )}
      </motion.div>
    </div>
  );
}
