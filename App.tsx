
import React, { useState, useRef, useEffect } from 'react';
import { Mic, Square, Download, FileAudio, AlertCircle, Loader2, Languages, Smartphone, FileText, LayoutList } from 'lucide-react';
import { RecordingStatus, TranscriptionSegment } from './types';
import { transcribeAudio } from './services/geminiService';
import { generateSrt, downloadSrt } from './utils/srtUtils';
import { TranscriptionEditor } from './components/TranscriptionEditor';
import { Visualizer } from './components/Visualizer';
import { PlainTextPanel } from './components/PlainTextPanel';

const App: React.FC = () => {
  const [status, setStatus] = useState<RecordingStatus>(RecordingStatus.IDLE);
  const [segments, setSegments] = useState<TranscriptionSegment[]>([]);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'editor' | 'text'>('editor');
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    });
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setDeferredPrompt(null);
    }
  };

  const startRecording = async () => {
    try {
      const userStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setStream(userStream);
      
      const mediaRecorder = new MediaRecorder(userStream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        processAudio(audioBlob);
      };

      mediaRecorder.start();
      setStatus(RecordingStatus.RECORDING);
      setError(null);
    } catch (err) {
      console.error("Error accessing microphone:", err);
      setError("請確認已開啟麥克風權限");
      setStatus(RecordingStatus.ERROR);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && status === RecordingStatus.RECORDING) {
      mediaRecorderRef.current.stop();
      stream?.getTracks().forEach(track => track.stop());
      setStream(null);
      setStatus(RecordingStatus.PROCESSING);
    }
  };

  const processAudio = async (blob: Blob) => {
    try {
      setStatus(RecordingStatus.PROCESSING);
      const reader = new FileReader();
      reader.readAsDataURL(blob);
      reader.onloadend = async () => {
        const base64Audio = (reader.result as string).split(',')[1];
        const newSegments = await transcribeAudio(base64Audio, 'audio/webm');
        setSegments(prev => [...prev, ...newSegments].sort((a, b) => a.startTime - b.startTime));
        setStatus(RecordingStatus.IDLE);
      };
    } catch (err) {
      console.error("Transcription error:", err);
      setError("轉錄失敗，請重試");
      setStatus(RecordingStatus.ERROR);
    }
  };

  const handleExport = () => {
    if (segments.length === 0) return;
    const srtContent = generateSrt(segments);
    downloadSrt(srtContent);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processAudio(file);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-2 md:p-8 pb-20">
      <div className="max-w-5xl mx-auto space-y-4 md:space-y-8">
        
        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 md:p-6 rounded-2xl shadow-sm border border-slate-100">
          <div className="flex items-center gap-3">
            <div className="p-2 gradient-bg rounded-xl text-white">
              <Languages size={24} />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">AudioTranscriber</h1>
              <p className="text-slate-500 text-xs font-medium">中英混錄 (繁體) 轉文字工具</p>
            </div>
          </div>
          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            {deferredPrompt && (
              <button
                onClick={handleInstallClick}
                className="flex shrink-0 items-center gap-2 px-3 py-1.5 bg-amber-50 text-amber-600 rounded-lg text-xs font-bold border border-amber-100"
              >
                <Smartphone size={16} />
                <span>安裝 App</span>
              </button>
            )}
            <label className="flex shrink-0 items-center gap-2 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg cursor-pointer transition-all text-xs font-semibold">
              <FileAudio size={16} />
              <span>上傳音檔</span>
              <input type="file" accept="audio/*" className="hidden" onChange={handleFileUpload} />
            </label>
            <button
              onClick={handleExport}
              disabled={segments.length === 0}
              className="flex shrink-0 items-center gap-2 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition-all text-xs font-semibold shadow-lg shadow-indigo-100"
            >
              <Download size={16} />
              <span>導出 SRT</span>
            </button>
          </div>
        </header>

        {/* Main Control Panel */}
        <section className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-slate-100 relative overflow-hidden">
          <div className="relative z-10 flex flex-col items-center gap-6 md:gap-8">
            <div className="text-center">
              <h2 className="text-lg md:text-xl font-semibold mb-1">
                {status === RecordingStatus.IDLE && "準備就緒"}
                {status === RecordingStatus.RECORDING && "正在錄音..."}
                {status === RecordingStatus.PROCESSING && "AI 正在進行高密度轉錄..."}
                {status === RecordingStatus.ERROR && "發生錯誤"}
              </h2>
              <p className="text-slate-400 text-xs">
                每行約 12-14 中文字 / 35-45 英文字，最多兩行
              </p>
            </div>

            <div className="flex items-center justify-center">
              {status === RecordingStatus.RECORDING ? (
                <button
                  onClick={stopRecording}
                  className="w-24 h-24 bg-rose-500 hover:bg-rose-600 text-white rounded-full flex items-center justify-center shadow-2xl shadow-rose-200 transition-all scale-110 active:scale-95 animate-pulse"
                >
                  <Square size={36} fill="currentColor" />
                </button>
              ) : (
                <button
                  onClick={startRecording}
                  disabled={status === RecordingStatus.PROCESSING}
                  className="w-24 h-24 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white rounded-full flex items-center justify-center shadow-2xl shadow-indigo-200 transition-all hover:scale-105 active:scale-95"
                >
                  {status === RecordingStatus.PROCESSING ? (
                    <Loader2 size={36} className="animate-spin" />
                  ) : (
                    <Mic size={36} />
                  )}
                </button>
              )}
            </div>

            <div className="w-full max-w-sm">
              <Visualizer stream={stream} isActive={status === RecordingStatus.RECORDING} />
            </div>

            {error && (
              <div className="flex items-center gap-2 text-rose-600 bg-rose-50 px-4 py-2 rounded-xl border border-rose-100 text-sm animate-bounce">
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}
          </div>
          
          <div className="absolute top-0 right-0 -mr-16 -mt-16 w-48 h-48 bg-indigo-50 rounded-full opacity-40 blur-3xl pointer-events-none"></div>
        </section>

        {/* Tabs & Output Section */}
        <section className="bg-white p-5 md:p-8 rounded-3xl shadow-sm border border-slate-100">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-4">
            <div className="flex bg-slate-100 p-1 rounded-xl w-full sm:w-auto">
              <button
                onClick={() => setActiveTab('editor')}
                className={`flex items-center justify-center gap-2 flex-1 sm:flex-none px-4 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'editor' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
              >
                <LayoutList size={18} />
                <span>SRT 編輯</span>
              </button>
              <button
                onClick={() => setActiveTab('text')}
                className={`flex items-center justify-center gap-2 flex-1 sm:flex-none px-4 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'text' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
              >
                <FileText size={18} />
                <span>純逐字稿</span>
              </button>
            </div>
            <span className="bg-indigo-50 text-indigo-600 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider self-end sm:self-center">
              共 {segments.length} 段
            </span>
          </div>

          <div className="mt-4">
            {activeTab === 'editor' ? (
              <TranscriptionEditor segments={segments} onUpdate={setSegments} />
            ) : (
              <PlainTextPanel segments={segments} />
            )}
          </div>
        </section>
      </div>

      <footer className="mt-8 text-center text-slate-400 text-[10px] uppercase tracking-widest">
        Professional Subtitle Editor • Traditional Chinese Support
      </footer>
    </div>
  );
};

export default App;
