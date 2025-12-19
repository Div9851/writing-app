import type { Question, QuestionWithProgress, AnswerResponse } from "../types";

const API_BASE = import.meta.env.VITE_API_BASE_URL
  ? new URL("/api", import.meta.env.VITE_API_BASE_URL).toString()
  : "/api";

export async function getNextQuestion(): Promise<QuestionWithProgress> {
  const response = await fetch(`${API_BASE}/question/next`);
  if (!response.ok) {
    throw new Error("問題の取得に失敗しました");
  }
  return response.json();
}

export async function submitAnswer(
  questionId: number,
  userAnswer: string,
  correctAnswer: string
): Promise<AnswerResponse> {
  const response = await fetch(`${API_BASE}/answer`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      question_id: questionId,
      user_answer: userAnswer,
      correct_answer: correctAnswer,
    }),
  });
  if (!response.ok) {
    throw new Error("解答の送信に失敗しました");
  }
  return response.json();
}

export async function getAllQuestions(): Promise<Question[]> {
  const response = await fetch(`${API_BASE}/questions`);
  if (!response.ok) {
    throw new Error("問題一覧の取得に失敗しました");
  }
  return response.json();
}

export async function addQuestion(
  japaneseText: string,
  englishText: string
): Promise<{ id: number; message: string }> {
  const response = await fetch(`${API_BASE}/questions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      japanese_text: japaneseText,
      english_text: englishText,
    }),
  });
  if (!response.ok) {
    throw new Error("問題の追加に失敗しました");
  }
  return response.json();
}

export async function updateQuestion(
  id: number,
  japaneseText: string,
  englishText: string
): Promise<{ message: string }> {
  const response = await fetch(`${API_BASE}/questions/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      japanese_text: japaneseText,
      english_text: englishText,
    }),
  });
  if (!response.ok) {
    throw new Error("問題の更新に失敗しました");
  }
  return response.json();
}

export async function deleteQuestion(id: number): Promise<{ message: string }> {
  const response = await fetch(`${API_BASE}/questions/${id}`, {
    method: "DELETE",
  });
  if (!response.ok) {
    throw new Error("問題の削除に失敗しました");
  }
  return response.json();
}

export async function resetProgress(id: number): Promise<{ message: string }> {
  const response = await fetch(`${API_BASE}/progress/reset/${id}`, {
    method: "POST",
  });
  if (!response.ok) {
    throw new Error("進捗のリセットに失敗しました");
  }
  return response.json();
}
