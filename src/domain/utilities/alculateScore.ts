// utils/intelligenceCalculator.ts

interface Question {
  id: number;
  text: string;
  intelligenceType: string;
}

interface Answer {
  questionId: number;
  answer: boolean; // true = Oui, false = Non
}

interface Scores {
  [intelligenceType: string]: number;
}

export function calculateIntelligenceScores(
  questions: Question[],
  answers: Answer[]
): Scores {
  const scores: Scores = {};

  // Initialiser tous les types avec 0
  for (const q of questions) {
    scores[q.intelligenceType] = 0;
  }

  // Parcourir les réponses
  for (const answer of answers) {
    if (answer.answer) {
      const question = questions.find((q) => q.id === answer.questionId);
      if (question) {
        scores[question.intelligenceType] += 1;
      }
    }
  }

  return scores;
}
