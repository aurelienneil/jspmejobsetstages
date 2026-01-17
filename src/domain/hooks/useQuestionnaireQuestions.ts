// hooks/useQuestionnaireQuestions.ts
"use client";

import { useEffect, useState } from "react";
import { fetchQuestionnaire } from "../utilities/questionnaireService";

export interface Question {
  id: string;
  label: string;
  type: string;
  options?: string[];
  sectionId?: string;
}

function extractQuestionsFromSection(section: any): Question[] {
  let questions: Question[] = [];

  // Ajouter les questions de cette section
  if (section.questions && Array.isArray(section.questions)) {
    questions.push(
      ...section.questions.map((q: any) => ({
        id: q.id,
        label: q.translations?.fr?.label || "Question sans label",
        type: q.type,
        options: q.choices || [],
        sectionId: section.id,
      }))
    );
  }

  // Ajouter les questions des sous-sections
  if (section.subSections && Array.isArray(section.subSections)) {
    for (const sub of section.subSections) {
      questions.push(...extractQuestionsFromSection(sub));
    }
  }

  return questions;
}

export function useQuestionnaireQuestions(questionnaireId: string) {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!questionnaireId) return;

    const load = async () => {
      setLoading(true);
      try {
        const questionnaire: any = await fetchQuestionnaire(questionnaireId);

        const allQuestions: Question[] = [];
        if (questionnaire.sections && Array.isArray(questionnaire.sections)) {
          for (const section of questionnaire.sections) {
            allQuestions.push(...extractQuestionsFromSection(section));
          }
        }

        setQuestions(allQuestions);
      } catch (err) {
        console.error("Erreur lors du chargement du questionnaire :", err);
        setQuestions([]);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [questionnaireId]);

  return { questions, loading };
}
