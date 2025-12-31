
import React from 'react';
import { TranscriptionSegment } from '../types';
import { Trash2, Edit3, Clock } from 'lucide-react';

interface TranscriptionEditorProps {
  segments: TranscriptionSegment[];
  onUpdate: (updatedSegments: TranscriptionSegment[]) => void;
}

export const TranscriptionEditor: React.FC<TranscriptionEditorProps> = ({ segments, onUpdate }) => {
  const handleTextChange = (id: string, newText: string) => {
    onUpdate(segments.map(s => s.id === id ? { ...s, text: newText } : s));
  };

  const handleTimeChange = (id: string, field: 'startTime' | 'endTime', value: string) => {
    const numValue = parseFloat(value);
    if (isNaN(numValue)) return;
    onUpdate(segments.map(s => s.id === id ? { ...s, [field]: numValue } : s));
  };

  const removeSegment = (id: string) => {
    onUpdate(segments.filter(s => s.id !== id));
  };

  return (
    <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar">
      {segments.length === 0 ? (
        <div className="text-center py-20 text-slate-400 border-2 border-dashed border-slate-200 rounded-xl">
          <p>No segments yet. Start recording to generate transcription.</p>
        </div>
      ) : (
        segments.map((segment) => (
          <div key={segment.id} className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 group transition-all hover:shadow-md">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex flex-row sm:flex-col gap-2 min-w-[150px]">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                  <Clock size={14} />
                  <span>START</span>
                </div>
                <input
                  type="number"
                  step="0.1"
                  value={segment.startTime}
                  onChange={(e) => handleTimeChange(segment.id, 'startTime', e.target.value)}
                  className="mono text-sm bg-slate-50 border-none rounded px-2 py-1 w-20 focus:ring-2 focus:ring-indigo-500 outline-none"
                />
                <div className="flex items-center gap-2 text-xs font-medium text-slate-500 sm:mt-2">
                  <Clock size={14} />
                  <span>END</span>
                </div>
                <input
                  type="number"
                  step="0.1"
                  value={segment.endTime}
                  onChange={(e) => handleTimeChange(segment.id, 'endTime', e.target.value)}
                  className="mono text-sm bg-slate-50 border-none rounded px-2 py-1 w-20 focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
              
              <div className="flex-grow">
                <div className="flex items-center gap-2 mb-2 text-xs font-bold text-slate-400 uppercase tracking-widest">
                  <Edit3 size={14} />
                  <span>Text Output</span>
                </div>
                <textarea
                  value={segment.text}
                  onChange={(e) => handleTextChange(segment.id, e.target.value)}
                  className="w-full text-slate-700 bg-transparent border-none focus:ring-0 resize-none min-h-[60px] text-lg leading-relaxed outline-none"
                  placeholder="Segment text..."
                />
              </div>

              <div className="flex items-start">
                <button
                  onClick={() => removeSegment(segment.id)}
                  className="p-2 text-slate-300 hover:text-rose-500 transition-colors"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  );
};
