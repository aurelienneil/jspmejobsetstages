"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

export interface TutorialStep {
  title: string;
  description?: string;
  media?: React.ReactNode; // Vidéo, GIF, image, Lottie…
  targetSelector?: string; // CSS selector pour pointer l’élément
  autoPlayMedia?: boolean;
}

interface AdvancedTutorialProps {
  steps: TutorialStep[];
}

export const AdvancedTutorial: React.FC<AdvancedTutorialProps> = ({ steps }) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [showTutorial, setShowTutorial] = useState(false);
  const [minimized, setMinimized] = useState(false);

  useEffect(() => {
    const dismissed = localStorage.getItem("tutorialDismissed");
    if (!dismissed) setShowTutorial(true);
  }, []);

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep((s) => s + 1);
    } else {
      setMinimized(true);
      setShowTutorial(false);
      localStorage.setItem("tutorialDismissed", "true");
    }
  };

  const handleRestore = () => {
    setShowTutorial(true);
    setMinimized(false);
    setCurrentStep(0);
  };

  const handleDontShowAgain = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) localStorage.setItem("tutorialDismissed", "true");
    else localStorage.removeItem("tutorialDismissed");
  };

  // Calcul position de l’élément cible pour la flèche/marque
  const getTargetPosition = () => {
    const selector = steps[currentStep].targetSelector;
    if (!selector) return { top: 0, left: 0 };
    const el = document.querySelector(selector);
    if (!el) return { top: 0, left: 0 };
    const rect = el.getBoundingClientRect();
    return { top: rect.top + rect.height / 2, left: rect.left + rect.width / 2 };
  };

  const targetPos = getTargetPosition();

  return (
    <>
      {/* Icône flottante pour rouvrir le tutoriel */}
      {minimized && (
        <button
          onClick={handleRestore}
          className="fixed bottom-6 right-6 z-50 bg-blue-600 text-white p-5 rounded-full shadow-xl  hover:scale-105 transition-transform"
        >
          🎓
        </button>
      )}

      <AnimatePresence>
        {showTutorial && !minimized && (
          <motion.div
            className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center z-50 p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            {/* Flèche ou main pointant l’élément cible */}
            {steps[currentStep].targetSelector && (
              <motion.div
                className="absolute w-12 h-12 bg-blue-500 rounded-full flex items-center justify-center text-white shadow-xl"
                style={{
                  top: targetPos.top,
                  left: targetPos.left,
                  transform: "translate(-50%, -50%) rotate(0deg)",
                }}
                animate={{ y: [0, -10, 0], rotate: [0, -10, 0] }}
                transition={{ repeat: Infinity, duration: 1 }}
              >
                👆
              </motion.div>
            )}

            {/* Contenu principal du tutoriel */}
            <motion.div
              className="bg-white rounded-3xl w-full h-full max-w-5xl max-h-[90vh] overflow-auto relative flex flex-col items-center p-8 shadow-2xl"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: "spring", stiffness: 250, damping: 25 }}
            >
              {steps[currentStep].media && (
                <div className="mb-6 w-full flex justify-center">
                  {steps[currentStep].media}
                </div>
              )}

              <h2 className="text-3xl font-bold mb-3 text-center">
                {steps[currentStep].title}
              </h2>
              {steps[currentStep].description && (
                <p className="text-gray-800 text-lg mb-6 text-center">
                  {steps[currentStep].description}
                </p>
              )}

              <div className="flex justify-between items-center w-full mt-auto">
                <label className="flex items-center gap-2 text-sm text-gray-600">
                  <input type="checkbox" onChange={handleDontShowAgain} />
                  Ne plus montrer
                </label>
                <button
                  onClick={handleNext}
                  className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition text-lg font-semibold"
                >
                  {currentStep === steps.length - 1 ? "Terminé" : "Suivant"}
                </button>
              </div>

              <button
                onClick={() => setShowTutorial(false)}
                className="absolute top-5 right-5 text-gray-600 hover:text-gray-800 text-2xl"
              >
                ✕
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
