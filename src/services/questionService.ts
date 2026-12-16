import type { Question } from '../game/types/game';

export type VisibleQuestion = Pick<Question, 'id' | 'levelId' | 'content' | 'answers' | 'textbookReference' | 'difficulty'>;
export type RankedQuestion = VisibleQuestion & { usedHint: string | null };

let practice = new Map<string, Question>();
export async function loadPracticeQuestions(): Promise<void> {
  if (practice.size > 0) return;
  const response = await fetch(`${import.meta.env.BASE_URL}practice/questions.json`, { signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error('practice_questions_unavailable');
  const questions = await response.json() as Question[];
  if (questions.length !== 14) throw new Error('invalid_practice_bank');
  practice = new Map(questions.map((q) => [q.id, q]));
}

export function practiceQuestion(id: string): Question {
  const question = practice.get(id);
  if (!question) throw new Error('practice_question_missing');
  return question;
}
