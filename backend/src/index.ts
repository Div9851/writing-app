import { Env, Question, UserProgress, AnswerRequest } from "./types";
import {
  calculateSpacedRepetition,
  normalizeAndCompare,
} from "./spacedRepetition";

// CORS ヘッダー
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

function jsonResponse(data: any, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      ...corsHeaders,
    },
  });
}

function errorResponse(message: string, status = 400) {
  return jsonResponse({ error: message }, status);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    // OPTIONS リクエスト（CORS プリフライト）
    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    const url = new URL(request.url);
    const path = url.pathname;

    try {
      // GET /api/question/next - 次に復習する問題を取得
      if (path === "/api/question/next" && request.method === "GET") {
        // 1. まず復習期限を過ぎた問題を検索（間隔反復の優先）
        const dueQuestion = await env.DB.prepare(
          `SELECT q.*, up.easiness_factor, up.interval, up.repetitions, up.next_review_date
           FROM questions q
           LEFT JOIN user_progress up ON q.id = up.question_id
           WHERE up.next_review_date <= datetime('now')
           ORDER BY up.next_review_date ASC
           LIMIT 1`
        ).first<Question & UserProgress>();

        if (dueQuestion) {
          return jsonResponse(dueQuestion);
        }

        // 2. 復習期限を過ぎた問題がない場合、全問題からランダムに1問出題
        const randomQuestion = await env.DB.prepare(
          `SELECT q.*, up.easiness_factor, up.interval, up.repetitions, up.next_review_date
           FROM questions q
           LEFT JOIN user_progress up ON q.id = up.question_id
           ORDER BY RANDOM()
           LIMIT 1`
        ).first<Question & UserProgress>();

        if (!randomQuestion) {
          return errorResponse("問題がありません", 404);
        }

        return jsonResponse(randomQuestion);
      }

      // POST /api/answer - 解答を送信して採点
      if (path === "/api/answer" && request.method === "POST") {
        const body: AnswerRequest = await request.json();
        const { question_id, user_answer, correct_answer } = body;

        if (!question_id || !user_answer || !correct_answer) {
          return errorResponse("必要なパラメータが不足しています");
        }

        // 解答の正誤判定
        const isCorrect = normalizeAndCompare(user_answer, correct_answer);

        // 現在の学習進捗を取得
        const progress = await env.DB.prepare(
          "SELECT * FROM user_progress WHERE question_id = ?"
        )
          .bind(question_id)
          .first<UserProgress>();

        if (!progress) {
          return errorResponse("問題の進捗が見つかりません", 404);
        }

        // 間隔反復アルゴリズムで次回復習日を計算
        const srResult = calculateSpacedRepetition(
          isCorrect,
          progress.easiness_factor,
          progress.interval,
          progress.repetitions
        );

        // 進捗を更新
        await env.DB.prepare(
          `UPDATE user_progress 
           SET easiness_factor = ?, 
               interval = ?, 
               repetitions = ?, 
               next_review_date = ?, 
               last_reviewed_at = datetime('now')
           WHERE question_id = ?`
        )
          .bind(
            srResult.easiness_factor,
            srResult.interval,
            srResult.repetitions,
            srResult.next_review_date,
            question_id
          )
          .run();

        return jsonResponse({
          is_correct: isCorrect,
          next_review_date: srResult.next_review_date,
          interval: srResult.interval,
        });
      }

      // GET /api/questions - 全問題一覧を取得
      if (path === "/api/questions" && request.method === "GET") {
        const questions = await env.DB.prepare(
          "SELECT * FROM questions ORDER BY id DESC"
        ).all<Question>();

        return jsonResponse(questions.results);
      }

      // POST /api/questions - 新しい問題を追加
      if (path === "/api/questions" && request.method === "POST") {
        const body: Partial<Question> = await request.json();
        const { japanese_text, english_text } = body;

        if (!japanese_text || !english_text) {
          return errorResponse("日本語と英語のテキストが必要です");
        }

        // 問題を追加
        const result = await env.DB.prepare(
          "INSERT INTO questions (japanese_text, english_text) VALUES (?, ?) RETURNING id"
        )
          .bind(japanese_text, english_text)
          .first<{ id: number }>();

        if (!result) {
          return errorResponse("問題の追加に失敗しました", 500);
        }

        // 進捗レコードを作成
        await env.DB.prepare(
          `INSERT INTO user_progress (question_id, easiness_factor, interval, repetitions, next_review_date)
           VALUES (?, 2.5, 0, 0, datetime('now'))`
        )
          .bind(result.id)
          .run();

        return jsonResponse(
          { id: result.id, message: "問題を追加しました" },
          201
        );
      }

      // PUT /api/questions/:id - 問題を更新
      if (path.startsWith("/api/questions/") && request.method === "PUT") {
        const id = parseInt(path.split("/").pop() || "");
        if (isNaN(id)) {
          return errorResponse("無効なIDです");
        }

        const body: Partial<Question> = await request.json();
        const { japanese_text, english_text } = body;

        if (!japanese_text || !english_text) {
          return errorResponse("日本語と英語のテキストが必要です");
        }

        await env.DB.prepare(
          "UPDATE questions SET japanese_text = ?, english_text = ? WHERE id = ?"
        )
          .bind(japanese_text, english_text, id)
          .run();

        return jsonResponse({ message: "問題を更新しました" });
      }

      // DELETE /api/questions/:id - 問題を削除
      if (path.startsWith("/api/questions/") && request.method === "DELETE") {
        const id = parseInt(path.split("/").pop() || "");
        if (isNaN(id)) {
          return errorResponse("無効なIDです");
        }

        await env.DB.prepare("DELETE FROM questions WHERE id = ?")
          .bind(id)
          .run();

        return jsonResponse({ message: "問題を削除しました" });
      }

      // POST /api/progress/reset/:id - 特定の問題の進捗をリセット
      if (
        path.startsWith("/api/progress/reset/") &&
        request.method === "POST"
      ) {
        const id = parseInt(path.split("/").pop() || "");
        if (isNaN(id)) {
          return errorResponse("無効なIDです");
        }

        await env.DB.prepare(
          `UPDATE user_progress 
           SET easiness_factor = 2.5, 
               interval = 0, 
               repetitions = 0, 
               next_review_date = datetime('now'),
               last_reviewed_at = NULL
           WHERE question_id = ?`
        )
          .bind(id)
          .run();

        return jsonResponse({ message: "進捗をリセットしました" });
      }

      return errorResponse("エンドポイントが見つかりません", 404);
    } catch (error) {
      console.error("Error:", error);
      return errorResponse(
        `サーバーエラー: ${
          error instanceof Error ? error.message : "不明なエラー"
        }`,
        500
      );
    }
  },
};
