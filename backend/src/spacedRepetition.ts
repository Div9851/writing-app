import { SpacedRepetitionResult } from "./types";

/**
 * SM-2アルゴリズムを使用した間隔反復の計算
 * @param isCorrect 解答が正解かどうか
 * @param currentEF 現在の容易度因子 (Easiness Factor)
 * @param currentInterval 現在の間隔（日数）
 * @param currentRepetitions 現在の連続正解回数
 * @returns 更新された学習進捗データ
 */
export function calculateSpacedRepetition(
  isCorrect: boolean,
  currentEF: number,
  currentInterval: number,
  currentRepetitions: number
): SpacedRepetitionResult {
  let newEF = currentEF;
  let newInterval = currentInterval;
  let newRepetitions = currentRepetitions;

  if (isCorrect) {
    // 正解の場合
    // 容易度因子を微調整（最低値: 1.3）
    newEF = Math.max(1.3, currentEF + 0.1);

    // 間隔の計算
    if (newRepetitions === 0) {
      newInterval = 1; // 1日後
    } else if (newRepetitions === 1) {
      newInterval = 6; // 6日後
    } else {
      newInterval = Math.round(currentInterval * newEF);
    }

    newRepetitions++;
  } else {
    // 不正解の場合
    // 容易度因子を下げる（最低値: 1.3）
    newEF = Math.max(1.3, currentEF - 0.2);

    // 間隔と連続正解回数をリセット
    newInterval = 1;
    newRepetitions = 0;
  }

  // 次回復習日を計算
  const nextReviewDate = new Date();
  nextReviewDate.setDate(nextReviewDate.getDate() + newInterval);

  return {
    easiness_factor: newEF,
    interval: newInterval,
    repetitions: newRepetitions,
    next_review_date: nextReviewDate.toISOString(),
  };
}

/**
 * 2つの文字列を正規化して比較
 * 空白を全て削除して比較することで、句読点の前後の空白を無視
 * @param str1 比較する文字列1
 * @param str2 比較する文字列2
 * @returns 正規化後の文字列が一致するかどうか
 */
export function normalizeAndCompare(str1: string, str2: string): boolean {
  const normalize = (s: string) => s.toLowerCase().replace(/\s+/g, ""); // 全ての空白を削除

  return normalize(str1) === normalize(str2);
}
