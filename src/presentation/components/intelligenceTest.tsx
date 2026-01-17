"use client";

import React, { useState, useEffect } from "react";
import questions from "@/domain/constants/questions.json";
import { calculateIntelligenceScores } from "@/domain/utilities/alculateScore";

interface Question {
  id: number;
  text: string;
  intelligenceType: string;
}

interface IntelligenceTestProps {
  forSelf: boolean;
  onFinish: () => void; // callback pour revenir au dashboard ou autre
}

export default function IntelligenceTest({ forSelf, onFinish }: IntelligenceTestProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<{ questionId: number; answer: boolean }[]>([]);
  const [finished, setFinished] = useState(false);
  const [scores, setScores] = useState<{ [key: string]: number }>({});
  const [resultsSeen, setResultsSeen] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [blocked, setBlocked] = useState(false);

  const currentQuestion: Question = (questions as Question[])[currentIndex];

  // ================== Vérification test récent ==================
  useEffect(() => {
    const checkRecentTest = async () => {
      if (!forSelf) {
        setLoading(false);
        return;
      }

      try {
        const res = await fetch("/api/users/test");
        if (!res.ok) {
          setErrorMessage("Impossible de vérifier les tests précédents");
          setLoading(false);
          return;
        }

        const data = await res.json();
        const tests = data.tests as { createdAt: string }[];

        if (tests && tests.length > 0) {
          // Tri par date décroissante
          tests.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
          const lastTestDate = new Date(tests[0].createdAt);
          const diffDays = (Date.now() - lastTestDate.getTime()) / (1000 * 60 * 60 * 24);

          if (diffDays < 7) {
            setErrorMessage(
              `Vous avez déjà passé un test il y a moins d'une semaine (${Math.ceil(
                7 - diffDays
              )} jour(s) restant avant de pouvoir refaire le test).`
            );
            setBlocked(true);
          }
        }
      } catch (err) {
        console.error("Erreur vérification test récent :", err);
        setErrorMessage("Impossible de vérifier les tests précédents.");
      } finally {
        setLoading(false);
      }
    };

    checkRecentTest();
  }, [forSelf]);

  // ================== Gestion réponse ==================
  const handleAnswer = async (answer: boolean) => {
    const newAnswers = [...answers, { questionId: currentQuestion.id, answer }];
    setAnswers(newAnswers);

    if (currentIndex + 1 < questions.length) {
      setCurrentIndex(currentIndex + 1);
    } else {
      // Test terminé
      const finalScores = calculateIntelligenceScores(questions as Question[], newAnswers);
      setScores(finalScores);
      setFinished(true);

      // Sauvegarde si c'est pour soi et que ce n'est pas bloqué
      if (forSelf && !blocked) {
        try {
          const res = await fetch("/api/users/test", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ scores: finalScores }),
          });

          if (!res.ok) {
            const data = await res.json();
            setErrorMessage(data.error || "Erreur lors de l'enregistrement du test");
          } else {
            console.log("Test enregistré avec succès");
          }
        } catch (err) {
          console.error("Erreur lors de l'enregistrement du test", err);
          setErrorMessage("Erreur serveur lors de l'enregistrement du test");
        }
      }
    }
  };

  // ================== Affichage ==================
  if (loading) {
    return <p className="p-6 text-center">Chargement...</p>;
  }

  if (blocked) {
    return (
      <div className="p-6 max-w-2xl mx-auto bg-white shadow rounded-lg text-center">
        <h2 className="text-xl font-bold mb-4">Test indisponible</h2>
        <p className="text-red-600">{errorMessage}</p>
        <button
          onClick={onFinish}
          className="mt-4 px-6 py-2 bg-blue-600 text-white rounded hover:bg-blue-500"
        >
          Retour
        </button>
      </div>
    );
  }

  if (finished && !resultsSeen) {
    return (
      <div className="p-6 max-w-2xl mx-auto bg-white shadow rounded-lg">
        <h2 className="text-2xl font-bold mb-4">Résultats du test</h2>
        {errorMessage && (
          <div className="mb-4 p-3 bg-red-100 text-red-700 rounded">{errorMessage}</div>
        )}
        <ul className="space-y-2 mb-6">
          {Object.entries(scores).map(([type, score]) => (
            <li key={type} className="p-3 rounded-lg shadow bg-gray-100 flex justify-between">
              <span className="font-medium capitalize">{type}</span>
              <span className="font-semibold">{score}</span>
            </li>
          ))}
        </ul>
        <button
          onClick={() => setResultsSeen(true)}
          className="px-6 py-3 bg-blue-600 text-white rounded-lg shadow hover:bg-blue-500"
        >
          Continuer
        </button>
      </div>
    );
  }

  // ================== Questions ==================
  return (
    <div className="p-6 max-w-2xl mx-auto bg-white shadow rounded-lg">
      <h2 className="text-xl font-semibold mb-4">
        Question {currentIndex + 1} / {questions.length}
      </h2>
      <p className="text-lg mb-6">{currentQuestion.text}</p>

      <div className="flex gap-4">
        <button
          onClick={() => handleAnswer(true)}
          className="px-6 py-2 bg-green-500 text-white rounded-lg shadow hover:bg-green-600"
        >
          Oui
        </button>
        <button
          onClick={() => handleAnswer(false)}
          className="px-6 py-2 bg-red-500 text-white rounded-lg shadow hover:bg-red-600"
        >
          Non
        </button>
      </div>
    </div>
  );
}
