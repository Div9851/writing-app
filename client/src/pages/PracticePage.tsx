import { useState, useEffect } from "react";
import { SpeakerWaveIcon } from "@heroicons/react/24/outline";
import { getNextQuestion, submitAnswer } from "../api/client";
import type { QuestionWithProgress } from "../types";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  rectSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

// Fisher-Yatesアルゴリズムで配列をシャッフル
function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

// 英文を単語に分割（" , . ' ! ? は個別の単語として扱う）
function splitIntoWords(text: string): string[] {
  // 単語 または " , . ' ! ? を個別に抽出
  return text.match(/[^\s",.'!?]+|[",.'!?]/g) || [];
}

interface WordItem {
  id: string;
  word: string;
  originalIndex: number; // 元のインデックスを保持
}

interface SortableWordProps {
  id: string;
  word: string;
  isSubmitted: boolean;
  onRemove: () => void;
}

function SortableWord({ id, word, isSubmitted, onRemove }: SortableWordProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id, disabled: isSubmitted });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const handleClick = (e: React.MouseEvent) => {
    if (!isSubmitted) {
      e.stopPropagation();
      onRemove();
    }
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      onClick={handleClick}
      className={`px-3 py-1.5 md:px-4 md:py-2 bg-blue-500 text-white border-2 border-blue-600 rounded-md font-medium text-sm md:text-base ${
        isSubmitted
          ? "cursor-not-allowed opacity-70"
          : "cursor-pointer hover:bg-red-500 hover:border-red-600 hover:shadow-lg"
      }`}
    >
      <span {...listeners} className="cursor-grab active:cursor-grabbing">
        {word}
      </span>
    </div>
  );
}

interface PracticePageProps {
  speak: (text: string) => void;
}

export default function PracticePage({ speak }: PracticePageProps) {
  const [question, setQuestion] = useState<QuestionWithProgress | null>(null);
  const [availableWords, setAvailableWords] = useState<WordItem[]>([]);
  const [selectedWords, setSelectedWords] = useState<WordItem[]>([]);
  const [usedIndices, setUsedIndices] = useState<Set<number>>(new Set());
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [result, setResult] = useState<{
    isCorrect: boolean;
    nextReviewDate: string;
    interval: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isCompleted, setIsCompleted] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: 200,
        tolerance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const loadNextQuestion = async () => {
    try {
      setLoading(true);
      setError(null);
      setIsCompleted(false);
      const nextQuestion = await getNextQuestion();
      setQuestion(nextQuestion);

      const wordArray = splitIntoWords(nextQuestion.english_text);
      const wordItems: WordItem[] = wordArray.map((word, index) => ({
        id: `word-${index}`,
        word: word,
        originalIndex: index,
      }));
      const shuffled = shuffleArray(wordItems);
      setAvailableWords(shuffled);
      setSelectedWords([]);
      setUsedIndices(new Set());

      setIsSubmitted(false);
      setResult(null);
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "エラーが発生しました";

      if (
        errorMessage.includes("問題の取得に失敗") ||
        errorMessage.includes("復習する問題がありません")
      ) {
        setIsCompleted(true);
      } else {
        setError(errorMessage);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNextQuestion();
  }, []);

  const handleWordClick = (wordItem: WordItem) => {
    if (isSubmitted || usedIndices.has(wordItem.originalIndex)) return;
    setSelectedWords([...selectedWords, wordItem]);
    setUsedIndices(new Set([...usedIndices, wordItem.originalIndex]));
  };

  const handleRemoveWord = (indexToRemove: number) => {
    if (isSubmitted) return;
    const removedWord = selectedWords[indexToRemove];
    const newSelectedWords = selectedWords.filter(
      (_, i) => i !== indexToRemove
    );
    setSelectedWords(newSelectedWords);

    const newUsedIndices = new Set(usedIndices);
    newUsedIndices.delete(removedWord.originalIndex);
    setUsedIndices(newUsedIndices);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      setSelectedWords((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };

  const handleReset = () => {
    setSelectedWords([]);
    setUsedIndices(new Set());
  };

  const handleSubmit = async () => {
    if (!question || selectedWords.length === 0) return;

    const userAnswer = selectedWords.map((item) => item.word).join(" ");

    try {
      const response = await submitAnswer(
        question.id,
        userAnswer,
        question.english_text
      );
      setResult({
        isCorrect: response.is_correct,
        nextReviewDate: response.next_review_date,
        interval: response.interval,
      });
      setIsSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "エラーが発生しました");
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto p-4 md:p-8">
        <div className="text-center text-lg md:text-xl text-gray-600">
          読み込み中...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-4xl mx-auto p-4 md:p-8">
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 md:px-6 md:py-4 rounded-lg">
          <p className="mb-3 md:mb-4 text-sm md:text-base">{error}</p>
          <button
            onClick={loadNextQuestion}
            className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 md:px-6 rounded-lg transition-colors text-sm md:text-base"
          >
            再試行
          </button>
        </div>
      </div>
    );
  }

  if (isCompleted) {
    return (
      <div className="max-w-4xl mx-auto p-4 md:p-8">
        <div className="bg-white rounded-xl shadow-lg p-4 md:p-8">
          <div className="bg-green-100 border-2 border-green-500 rounded-lg p-6 md:p-8 text-center">
            <h2 className="text-2xl md:text-3xl font-bold text-green-800 mb-2">
              🎉 おめでとう！
            </h2>
            <h3 className="text-lg md:text-xl text-green-700 mb-4">
              全ての問題をクリアしました！
            </h3>
          </div>
        </div>
      </div>
    );
  }

  if (!question) {
    return (
      <div className="max-w-4xl mx-auto p-4 md:p-8">
        <p className="text-center text-gray-600 text-sm md:text-base">
          問題がありません
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8">
      <div className="bg-white rounded-xl shadow-lg p-4 md:p-8">
        <h2 className="text-2xl md:text-3xl font-bold text-gray-800 mb-4 md:mb-6">
          問題
        </h2>

        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-4 md:p-6 mb-4 md:mb-6">
          <h3 className="text-xs md:text-sm font-semibold text-gray-600 mb-2">
            日本語
          </h3>
          <p className="text-base md:text-xl font-medium text-gray-800">
            {question.japanese_text}
          </p>
        </div>

        {/* 解答エリア */}
        <div className="mb-4 md:mb-6">
          <h3 className="text-xs md:text-sm font-semibold text-gray-600 mb-2 md:mb-3">
            あなたの解答
          </h3>
          <div className="bg-white border-2 border-blue-400 rounded-lg p-3 md:p-4 min-h-[80px] md:min-h-[100px]">
            {selectedWords.length > 0 ? (
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
              >
                <SortableContext
                  items={selectedWords.map((item) => item.id)}
                  strategy={rectSortingStrategy}
                >
                  <div className="flex flex-wrap gap-2">
                    {selectedWords.map((wordItem, index) => (
                      <SortableWord
                        key={wordItem.id}
                        id={wordItem.id}
                        word={wordItem.word}
                        isSubmitted={isSubmitted}
                        onRemove={() => handleRemoveWord(index)}
                      />
                    ))}
                  </div>
                </SortableContext>
              </DndContext>
            ) : null}
          </div>
        </div>

        {/* 単語選択エリア */}
        <div className="mb-4 md:mb-6">
          <h3 className="text-xs md:text-sm font-semibold text-gray-600 mb-2 md:mb-3">
            単語を選択
          </h3>
          <div className="flex flex-wrap gap-2 md:gap-3">
            {availableWords.map((wordItem) => (
              <button
                key={wordItem.id}
                className={`px-4 py-2 md:px-6 md:py-3 rounded-lg cursor-pointer transition-all duration-300 font-medium text-sm md:text-base ${
                  usedIndices.has(wordItem.originalIndex)
                    ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                    : "bg-green-500 text-white hover:bg-green-600 hover:-translate-y-1"
                } disabled:bg-gray-300 disabled:cursor-not-allowed disabled:opacity-60`}
                onClick={() => handleWordClick(wordItem)}
                disabled={
                  isSubmitted || usedIndices.has(wordItem.originalIndex)
                }
              >
                {wordItem.word}
              </button>
            ))}
          </div>
        </div>

        <div className="flex gap-2 md:gap-4 justify-center mb-4 md:mb-6">
          <button
            onClick={handleReset}
            disabled={isSubmitted || selectedWords.length === 0}
            className="px-4 py-2 md:px-8 md:py-3 bg-gray-500 hover:bg-gray-600 text-white rounded-lg font-semibold text-sm md:text-base transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            やり直し
          </button>
          <button
            onClick={handleSubmit}
            disabled={isSubmitted || selectedWords.length === 0}
            className="px-4 py-2 md:px-8 md:py-3 bg-green-600 hover:bg-green-700 text-white rounded-lg font-semibold text-sm md:text-base transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            提出
          </button>
        </div>

        {isSubmitted && result && (
          <div
            className={`rounded-lg p-4 md:p-6 ${
              result.isCorrect
                ? "bg-green-100 border-2 border-green-500"
                : "bg-red-100 border-2 border-red-500"
            }`}
          >
            <h3 className="text-xl md:text-2xl font-bold mb-3 md:mb-4 text-center">
              {result.isCorrect ? "正解！ ✓" : "不正解 ✗"}
            </h3>
            <div className="space-y-2 mb-3 md:mb-4 text-sm md:text-base">
              <div className="flex items-center gap-2 text-gray-800">
                <span>{question.english_text}</span>
                <button
                  onClick={() => speak(question.english_text)}
                  className="p-1.5 md:p-2 hover:bg-blue-200 rounded-full transition-colors group flex-shrink-0"
                  title="音声で聞く"
                  aria-label="音声で英文を読み上げる"
                >
                  <SpeakerWaveIcon className="w-5 h-5 md:w-6 md:h-6 text-blue-600 group-hover:text-blue-800 transition-colors" />
                </button>
              </div>
            </div>
            <button
              onClick={loadNextQuestion}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 md:px-8 md:py-3 rounded-lg font-semibold text-sm md:text-base transition-colors"
            >
              次の問題へ
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
