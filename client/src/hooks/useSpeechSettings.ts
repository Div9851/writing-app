import { useState, useEffect } from "react";

export interface SpeechSettings {
  voiceName: string;
  rate: number;
  pitch: number;
  volume: number;
}

const DEFAULT_SETTINGS: SpeechSettings = {
  voiceName: "", // 空文字列の場合はデフォルトの音声を使用
  rate: 0.9,
  pitch: 1.0,
  volume: 1.0,
};

const STORAGE_KEY = "speech-settings";

// localStorageから初期設定を読み込む
function loadInitialSettings(): SpeechSettings {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    try {
      const parsed = JSON.parse(stored);
      return { ...DEFAULT_SETTINGS, ...parsed };
    } catch (error) {
      console.error("Failed to parse speech settings:", error);
    }
  }
  return DEFAULT_SETTINGS;
}

export function useSpeechSettings() {
  const [settings, setSettings] = useState<SpeechSettings>(loadInitialSettings);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  // 音声リストを取得
  useEffect(() => {
    const loadVoices = () => {
      const availableVoices = window.speechSynthesis.getVoices();
      // 英語の音声のみをフィルター
      const englishVoices = availableVoices.filter((voice) =>
        voice.lang.startsWith("en")
      );
      setVoices(englishVoices);
    };

    loadVoices();
    // 音声リストが非同期で読み込まれる場合があるため
    window.speechSynthesis.onvoiceschanged = loadVoices;

    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, []);

  // 設定を保存
  const saveSettings = (newSettings: SpeechSettings) => {
    setSettings(newSettings);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(newSettings));
  };

  // 音声を再生（設定を適用）
  const speak = (text: string) => {
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.rate = settings.rate;
    utterance.pitch = settings.pitch;
    utterance.volume = settings.volume;

    // 選択された音声を適用
    if (settings.voiceName) {
      const selectedVoice = voices.find((v) => v.name === settings.voiceName);
      if (selectedVoice) {
        utterance.voice = selectedVoice;
      }
    }

    window.speechSynthesis.speak(utterance);
  };

  return {
    settings,
    saveSettings,
    speak,
    voices,
  };
}
