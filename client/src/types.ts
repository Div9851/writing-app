export interface Question {
  id: number;
  japanese_text: string;
  english_text: string;
  created_at: string;
}

export interface QuestionWithProgress extends Question {
  easiness_factor: number;
  interval: number;
  repetitions: number;
  next_review_date: string;
}

export interface AnswerResponse {
  is_correct: boolean;
  next_review_date: string;
  interval: number;
}
