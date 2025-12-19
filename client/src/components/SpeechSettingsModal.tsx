import { useState } from "react";
import { XMarkIcon } from "@heroicons/react/24/outline";
import type { SpeechSettings } from "../hooks/useSpeechSettings";

interface SpeechSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: SpeechSettings;
  onSave: (settings: SpeechSettings) => void;
  voices: SpeechSynthesisVoice[];
  onPreview: (text: string, tempSettings: SpeechSettings) => void;
}

export default function SpeechSettingsModal({
  isOpen,
  onClose,
  settings,
  onSave,
  voices,
  onPreview,
}: SpeechSettingsModalProps) {
  const [tempSettings, setTempSettings] = useState<SpeechSettings>(settings);

  if (!isOpen) return null;

  const handleSave = () => {
    onSave(tempSettings);
    onClose();
  };

  const handlePreview = () => {
    onPreview(
      "Hello! This is a preview of the selected voice settings.",
      tempSettings
    );
  };

  return (
    <div
      className="fixed inset-0 bg-black/30 flex justify-center items-center z-50 p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl p-6 md:p-8 w-full max-w-2xl shadow-2xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-800">音声設定</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
            aria-label="閉じる"
          >
            <XMarkIcon className="w-6 h-6 text-gray-500" />
          </button>
        </div>

        <div className="space-y-6">
          {/* 音声選択 */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              音声の種類
            </label>
            <select
              value={tempSettings.voiceName}
              onChange={(e) =>
                setTempSettings({ ...tempSettings, voiceName: e.target.value })
              }
              className="w-full border-2 border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:border-blue-500 transition-colors"
            >
              <option value="">デフォルト</option>
              {voices.map((voice) => (
                <option key={voice.name} value={voice.name}>
                  {voice.name} ({voice.lang})
                </option>
              ))}
            </select>
          </div>

          {/* 読み上げ速度 */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              読み上げ速度: {tempSettings.rate.toFixed(1)}x
            </label>
            <input
              type="range"
              min="0.5"
              max="2.0"
              step="0.1"
              value={tempSettings.rate}
              onChange={(e) =>
                setTempSettings({
                  ...tempSettings,
                  rate: parseFloat(e.target.value),
                })
              }
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
            />
            <div className="flex justify-between text-xs text-gray-500 mt-1">
              <span>ゆっくり (0.5x)</span>
              <span>通常 (1.0x)</span>
              <span>速い (2.0x)</span>
            </div>
          </div>

          {/* ピッチ */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              ピッチ（音の高さ）: {tempSettings.pitch.toFixed(1)}
            </label>
            <input
              type="range"
              min="0.5"
              max="2.0"
              step="0.1"
              value={tempSettings.pitch}
              onChange={(e) =>
                setTempSettings({
                  ...tempSettings,
                  pitch: parseFloat(e.target.value),
                })
              }
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
            />
            <div className="flex justify-between text-xs text-gray-500 mt-1">
              <span>低い (0.5)</span>
              <span>通常 (1.0)</span>
              <span>高い (2.0)</span>
            </div>
          </div>

          {/* 音量 */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              音量: {Math.round(tempSettings.volume * 100)}%
            </label>
            <input
              type="range"
              min="0.0"
              max="1.0"
              step="0.1"
              value={tempSettings.volume}
              onChange={(e) =>
                setTempSettings({
                  ...tempSettings,
                  volume: parseFloat(e.target.value),
                })
              }
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
            />
            <div className="flex justify-between text-xs text-gray-500 mt-1">
              <span>0%</span>
              <span>50%</span>
              <span>100%</span>
            </div>
          </div>

          {/* プレビューボタン */}
          <button
            onClick={handlePreview}
            className="w-full bg-gray-600 hover:bg-gray-700 text-white px-6 py-3 rounded-lg font-semibold transition-colors"
          >
            プレビュー再生
          </button>
        </div>

        {/* 保存・キャンセルボタン */}
        <div className="flex gap-3 mt-6">
          <button
            onClick={handleSave}
            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-semibold transition-colors"
          >
            保存
          </button>
          <button
            onClick={onClose}
            className="flex-1 bg-gray-500 hover:bg-gray-600 text-white px-6 py-3 rounded-lg font-semibold transition-colors"
          >
            キャンセル
          </button>
        </div>
      </div>
    </div>
  );
}
