import { useState } from "react";
import { BrowserRouter as Router, Routes, Route, Link } from "react-router-dom";
import { Cog6ToothIcon } from "@heroicons/react/24/outline";
import PracticePage from "./pages/PracticePage";
import AdminPage from "./pages/AdminPage";
import SpeechSettingsModal from "./components/SpeechSettingsModal";
import {
  useSpeechSettings,
  type SpeechSettings,
} from "./hooks/useSpeechSettings";

function App() {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const { settings, saveSettings, speak, voices } = useSpeechSettings();

  const handlePreview = (text: string, tempSettings: SpeechSettings) => {
    // プレビュー用に一時的な設定で再生
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.rate = tempSettings.rate;
    utterance.pitch = tempSettings.pitch;
    utterance.volume = tempSettings.volume;

    if (tempSettings.voiceName) {
      const selectedVoice = voices.find(
        (v) => v.name === tempSettings.voiceName
      );
      if (selectedVoice) {
        utterance.voice = selectedVoice;
      }
    }

    window.speechSynthesis.speak(utterance);
  };

  return (
    <Router>
      <div className="min-h-screen bg-gray-50">
        <nav className="bg-gradient-to-r from-slate-800 to-slate-700 text-white shadow-lg">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-14 sm:h-16">
              <h1 className="text-lg sm:text-xl md:text-2xl font-bold">
                英作文練習アプリ
              </h1>
              <div className="flex gap-2 sm:gap-4 items-center">
                <Link
                  to="/"
                  className="px-3 py-2 sm:px-4 text-sm sm:text-base rounded-lg hover:bg-white/10 transition-colors duration-200"
                >
                  学習
                </Link>
                <Link
                  to="/admin"
                  className="px-3 py-2 sm:px-4 text-sm sm:text-base rounded-lg hover:bg-white/10 transition-colors duration-200"
                >
                  管理
                </Link>
                <button
                  onClick={() => setIsSettingsOpen(true)}
                  className="p-2 rounded-lg hover:bg-white/10 transition-colors duration-200"
                  title="音声設定"
                  aria-label="音声設定"
                >
                  <Cog6ToothIcon className="w-5 h-5 sm:w-6 sm:h-6" />
                </button>
              </div>
            </div>
          </div>
        </nav>

        <main>
          <Routes>
            <Route path="/" element={<PracticePage speak={speak} />} />
            <Route path="/admin" element={<AdminPage speak={speak} />} />
          </Routes>
        </main>

        <SpeechSettingsModal
          isOpen={isSettingsOpen}
          onClose={() => setIsSettingsOpen(false)}
          settings={settings}
          onSave={saveSettings}
          voices={voices}
          onPreview={handlePreview}
        />
      </div>
    </Router>
  );
}

export default App;
