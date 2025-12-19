import { useState, useEffect } from "react";
import {
  PencilIcon,
  TrashIcon,
  SpeakerWaveIcon,
} from "@heroicons/react/24/outline";
import {
  getAllQuestions,
  addQuestion,
  updateQuestion,
  deleteQuestion,
} from "../api/client";
import type { Question } from "../types";

const ITEMS_PER_PAGE = 10;

interface AdminPageProps {
  speak: (text: string) => void;
}

export default function AdminPage({ speak }: AdminPageProps) {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [formData, setFormData] = useState({
    japanese_text: "",
    english_text: "",
  });

  const loadQuestions = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getAllQuestions();
      setQuestions(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "エラーが発生しました");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQuestions();
  }, []);

  // 検索によるフィルタリング
  const filteredQuestions = questions.filter(
    (q) =>
      q.japanese_text.includes(searchQuery) ||
      q.english_text.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // ページネーションのバグ修正: 問題数が変わった時にページを調整
  useEffect(() => {
    const maxPage = Math.ceil(filteredQuestions.length / ITEMS_PER_PAGE);
    if (currentPage > maxPage && maxPage > 0) {
      setCurrentPage(maxPage);
    }
    // 検索クエリが変わったら最初のページに戻る
    if (searchQuery) {
      setCurrentPage(1);
    }
  }, [currentPage, filteredQuestions.length, searchQuery]);

  const handleEdit = (question: Question) => {
    setEditingId(question.id);
    setFormData({
      japanese_text: question.japanese_text,
      english_text: question.english_text,
    });
    setShowModal(true);
  };

  const handleAddNew = () => {
    setEditingId(null);
    setFormData({ japanese_text: "", english_text: "" });
    setShowModal(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("本当に削除しますか？")) return;

    try {
      await deleteQuestion(id);
      await loadQuestions();
    } catch (err) {
      setError(err instanceof Error ? err.message : "エラーが発生しました");
    }
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setFormData({ japanese_text: "", english_text: "" });
    setShowModal(false);
  };

  const handleModalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.japanese_text || !formData.english_text) {
      alert("日本語と英語の両方を入力してください");
      return;
    }

    try {
      if (editingId) {
        await updateQuestion(
          editingId,
          formData.japanese_text,
          formData.english_text
        );
      } else {
        await addQuestion(formData.japanese_text, formData.english_text);
      }

      setFormData({ japanese_text: "", english_text: "" });
      setEditingId(null);
      setShowModal(false);
      await loadQuestions();
    } catch (err) {
      setError(err instanceof Error ? err.message : "エラーが発生しました");
    }
  };

  // ページング計算（フィルタリング後の結果に対して）
  const totalPages = Math.ceil(filteredQuestions.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const currentQuestions = filteredQuestions.slice(startIndex, endIndex);

  const goToPage = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto p-4 md:p-8">
        <div className="text-center text-lg md:text-xl text-gray-600">
          読み込み中...
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-4 md:p-8">
      <div className="bg-white rounded-xl shadow-lg p-4 md:p-8">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-6">
          <div>
            <h2 className="text-2xl md:text-3xl font-bold text-gray-800">
              問題管理
            </h2>
            <p className="text-sm md:text-base text-gray-600 mt-1">
              全 {questions.length} 件の問題
            </p>
          </div>
          <button
            onClick={handleAddNew}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 md:px-6 md:py-3 rounded-lg font-semibold text-sm md:text-base transition-colors flex items-center gap-2 shadow-md hover:shadow-lg whitespace-nowrap"
          >
            <span className="text-lg md:text-xl">+</span>
            <span className="hidden sm:inline">新しい問題を追加</span>
            <span className="sm:hidden">追加</span>
          </button>
        </div>

        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 md:px-6 md:py-4 rounded-lg mb-6 text-sm md:text-base">
            {error}
          </div>
        )}

        {/* 検索バー */}
        {questions.length > 0 && (
          <div className="mb-6">
            <input
              type="text"
              placeholder="問題を検索（日本語または英語）..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-blue-500 transition-colors text-sm md:text-base"
            />
            {searchQuery && (
              <p className="text-sm text-gray-600 mt-2">
                検索結果: {filteredQuestions.length} 件
                {filteredQuestions.length !== questions.length && (
                  <button
                    onClick={() => setSearchQuery("")}
                    className="ml-2 text-blue-600 hover:text-blue-700 underline"
                  >
                    クリア
                  </button>
                )}
              </p>
            )}
          </div>
        )}

        {questions.length === 0 ? (
          <div className="text-center py-12 md:py-16">
            <p className="text-gray-500 text-base md:text-lg mb-4">
              問題がありません
            </p>
            <button
              onClick={handleAddNew}
              className="text-blue-600 hover:text-blue-700 font-semibold text-sm md:text-base"
            >
              最初の問題を追加する
            </button>
          </div>
        ) : filteredQuestions.length === 0 ? (
          <div className="text-center py-12 md:py-16">
            <p className="text-gray-500 text-base md:text-lg mb-4">
              「{searchQuery}」に一致する問題が見つかりませんでした
            </p>
            <button
              onClick={() => setSearchQuery("")}
              className="text-blue-600 hover:text-blue-700 font-semibold text-sm md:text-base"
            >
              検索をクリア
            </button>
          </div>
        ) : (
          <>
            {/* カードリスト */}
            <div className="flex flex-col gap-4 md:gap-6 mb-6 md:mb-8">
              {currentQuestions.map((question) => (
                <div
                  key={question.id}
                  className="relative bg-gradient-to-br from-white to-gray-50 border border-gray-200 rounded-xl p-4 md:p-6 shadow-md hover:shadow-xl transition-all duration-300 hover:-translate-y-1"
                >
                  {/* 右上のアクションボタン */}
                  <div className="absolute top-2 right-2 md:top-3 md:right-3 flex gap-1">
                    <button
                      onClick={() => handleEdit(question)}
                      className="p-1.5 md:p-2 rounded-full hover:bg-blue-100 transition-colors group"
                      title="編集"
                    >
                      <PencilIcon className="w-4 h-4 md:w-5 md:h-5 text-gray-500 group-hover:text-blue-600 transition-colors" />
                    </button>
                    <button
                      onClick={() => handleDelete(question.id)}
                      className="p-1.5 md:p-2 rounded-full hover:bg-red-100 transition-colors group"
                      title="削除"
                    >
                      <TrashIcon className="w-4 h-4 md:w-5 md:h-5 text-gray-500 group-hover:text-red-600 transition-colors" />
                    </button>
                  </div>

                  {/* カードコンテンツ */}
                  <div className="space-y-3 md:space-y-4 pr-14 md:pr-16">
                    <div>
                      <div className="flex items-center gap-2 mb-1 md:mb-2">
                        <span className="text-base md:text-lg">🇯🇵</span>
                        <span className="text-xs font-semibold text-gray-500 uppercase">
                          日本語
                        </span>
                      </div>
                      <p className="text-gray-800 font-medium text-base md:text-lg">
                        {question.japanese_text}
                      </p>
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-1 md:mb-2">
                        <span className="text-base md:text-lg">🇬🇧</span>
                        <span className="text-xs font-semibold text-gray-500 uppercase">
                          English
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <p className="text-gray-700 text-sm md:text-base">
                          {question.english_text}
                        </p>
                        <button
                          onClick={() => speak(question.english_text)}
                          className="p-1 md:p-1.5 hover:bg-blue-100 rounded-full transition-colors group flex-shrink-0"
                          title="音声で聞く"
                          aria-label="音声で英文を読み上げる"
                        >
                          <SpeakerWaveIcon className="w-4 h-4 md:w-5 md:h-5 text-blue-600 group-hover:text-blue-800 transition-colors" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* ページネーション */}
            {totalPages > 1 && (
              <div className="flex justify-center items-center gap-2 md:gap-3">
                <button
                  onClick={() => goToPage(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="px-3 py-2 md:px-4 md:py-2 rounded-lg border border-gray-300 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm md:text-base"
                >
                  <span className="hidden sm:inline">← 前へ</span>
                  <span className="sm:hidden">←</span>
                </button>

                <div className="px-3 py-2 text-sm md:text-base text-gray-700 font-medium">
                  {currentPage} / {totalPages}
                </div>

                <button
                  onClick={() => goToPage(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className="px-3 py-2 md:px-4 md:py-2 rounded-lg border border-gray-300 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm md:text-base"
                >
                  <span className="hidden sm:inline">次へ →</span>
                  <span className="sm:hidden">→</span>
                </button>
              </div>
            )}
          </>
        )}

        {/* モーダル */}
        {showModal && (
          <div
            className="fixed inset-0 bg-black/30 flex justify-center items-center z-50 p-0 md:p-4"
            onClick={handleCancelEdit}
          >
            <div
              className="bg-white rounded-none md:rounded-xl p-6 md:p-8 w-full h-full md:w-full md:h-auto md:max-w-5xl shadow-2xl overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-2xl font-bold text-gray-800 mb-6">
                {editingId ? "問題を編集" : "新しい問題を追加"}
              </h3>
              <form onSubmit={handleModalSubmit}>
                <div className="mb-4">
                  <label
                    htmlFor="modal-japanese"
                    className="block text-sm font-semibold text-gray-700 mb-2"
                  >
                    🇯🇵 日本語
                  </label>
                  <textarea
                    id="modal-japanese"
                    rows={3}
                    value={formData.japanese_text}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        japanese_text: e.target.value,
                      })
                    }
                    placeholder="私はペンを持っています。"
                    className="w-full border-2 border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:border-blue-500 transition-colors resize-y"
                  />
                </div>
                <div className="mb-6">
                  <label
                    htmlFor="modal-english"
                    className="block text-sm font-semibold text-gray-700 mb-2"
                  >
                    🇬🇧 English
                  </label>
                  <textarea
                    id="modal-english"
                    rows={3}
                    value={formData.english_text}
                    onChange={(e) =>
                      setFormData({ ...formData, english_text: e.target.value })
                    }
                    placeholder="I have a pen."
                    className="w-full border-2 border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:border-blue-500 transition-colors resize-y"
                  />
                </div>
                <div className="flex gap-3">
                  <button
                    type="submit"
                    className="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-semibold transition-colors"
                  >
                    {editingId ? "更新" : "追加"}
                  </button>
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    className="flex-1 bg-gray-500 hover:bg-gray-600 text-white px-6 py-3 rounded-lg font-semibold transition-colors"
                  >
                    キャンセル
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
