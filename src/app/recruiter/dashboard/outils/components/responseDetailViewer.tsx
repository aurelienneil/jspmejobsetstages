// components/ResponseDetailsViewer.tsx
"use client";

import { useQuestionnaireQuestions } from "@/domain/hooks/useQuestionnaireQuestions";
import { useState } from "react";

interface ResponseDetailsViewerProps {
  questionnaireId: string;
  responses: Record<string, any>; // { questionId : valeur }
}

export default function ResponseDetailsViewer({
  questionnaireId,
  responses,
}: ResponseDetailsViewerProps) {
  const [showQuestions, setShowQuestions] = useState(true);
  const { questions, loading } = useQuestionnaireQuestions(questionnaireId);

  if (loading) return <p className="text-center py-4">Chargement des questions...</p>;

  const renderAnswer = (q: any, answer: any) => {
    if (answer === undefined || answer === null) return "—";

    switch (q.type) {
      case "text":
      case "number":
      case "date":
        return answer.toString();
      case "range":
        return `${answer} / ${q.options?.[1] ?? 10}`;
      case "choice":
        if (Array.isArray(answer)) return answer.join(", ");
        return answer.toString();
      default:
        return JSON.stringify(answer);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto p-4">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold text-gray-800">Détails de la soumission</h2>
        <button
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition"
          onClick={() => setShowQuestions((p) => !p)}
        >
          {showQuestions ? "Masquer les questions" : "Afficher les questions"}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {questions.map((q) => {
          const answer = responses[q.id];

          return (
            <div
              key={q.id}
              className="bg-white p-4 rounded-lg shadow-sm hover:shadow-md transition overflow-hidden"
            >
              {showQuestions && (
                <p className="font-medium text-gray-900 mb-2">{q.label}</p>
              )}
              <div className="bg-gray-50 rounded-md p-3 border border-gray-200">
                <span className="text-gray-600 text-sm font-semibold">Réponse : </span>
                <span className="text-gray-800">{renderAnswer(q, answer)}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
