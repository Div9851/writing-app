export interface Question {
  id: number;
  japanese_text: string;
  english_text: string;
  created_at: string;
}

export interface UserProgress {
  id: number;
  question_id: number;
  easiness_factor: number;
  interval: number;
  repetitions: number;
  next_review_date: string;
  last_reviewed_at: string | null;
}

export interface Env {
  DB: D1Database;
}

export interface AnswerRequest {
  question_id: number;
  user_answer: string;
  correct_answer: string;
}

export interface SpacedRepetitionResult {
  easiness_factor: number;
  interval: number;
  repetitions: number;
  next_review_date: string;
}
