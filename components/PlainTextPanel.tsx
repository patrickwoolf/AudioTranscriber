
import React, { useMemo } from 'react';
import { TranscriptionSegment } from '../types';
import { Copy, Check, AlignLeft } from 'lucide-react';

interface PlainTextPanelProps {
  segments: TranscriptionSegment[];
}

export const PlainTextPanel: React.FC<PlainTextPanelProps> = ({ segments }) => {
  const [copied, setCopied] = React.useState(false);

  // 自動分段邏輯 - 調整為較寬鬆的判斷標準
  const paragraphs = useMemo(() => {
    if (segments.length === 0) return [];
    
    const sorted = [...segments].sort((a, b) => a.startTime - b.startTime);
    const result: string[][] = [[]];
    let currentParagraphIndex = 0;

    for (let i = 0; i < sorted.length; i++) {
      const current = sorted[i];
      const prev = sorted[i - 1];

      // 判斷是否需要分段 (標準放寬)：
      // 1. 如果與上一段的無聲間隔超過 3.5 秒 (原為 2.0 秒)
      // 2. 如果上一段文字結尾包含特定的段落結束標點且間隔超過 2.0 秒 (原為 1.2 秒)
      if (prev) {
        const gap = current.startTime - prev.endTime;
        const endsWithFullStop = /[。！？!?]$/.test(prev.text.trim());
        
        // 寬鬆判斷：只有在較長停頓或明顯語句結束且有一定停頓時才分段
        if (gap > 3.5 || (gap > 2.0 && endsWithFullStop)) {
          result.push([]);
          currentParagraphIndex++;
        }
      }

      // 將文字加入當前段落，並將內部的換行替換為空格以保持段落連貫
      result[currentParagraphIndex].push(current.text.replace(/\n/g, ' '));
    }

    return result.map(p => p.join(' '));
  }, [segments]);

  const fullText = paragraphs.join('\n\n');

  const handleCopy = () => {
    navigator.clipboard.writeText(fullText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="relative group">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2 text-slate-500 text-sm font-medium">
          <AlignLeft size={16} />
          <span>根據長停頓自動分段 (寬鬆模式)</span>
        </div>
        <button
          onClick={handleCopy}
          className="flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-all shadow-sm active:scale-95"
        >
          {copied ? <Check size={14} className="text-green-500" /> : <Copy size={14} />}
          {copied ? '已複製' : '複製全文內容'}
        </button>
      </div>

      <div className="w-full bg-slate-50 rounded-2xl p-6 md:p-8 min-h-[300px] max-h-[60vh] overflow-y-auto border border-slate-100 custom-scrollbar">
        {segments.length > 0 ? (
          <div className="space-y-6">
            {paragraphs.map((para, idx) => (
              <p key={idx} className="text-slate-700 text-lg leading-relaxed tracking-wide">
                {para}
              </p>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-slate-400 italic gap-3">
            <AlignLeft size={32} strokeWidth={1.5} />
            <span>尚未有轉錄內容，請開始錄音或上傳檔案</span>
          </div>
        )}
      </div>
    </div>
  );
};
