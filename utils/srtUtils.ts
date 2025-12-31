
import { TranscriptionSegment } from "../types";

function formatSrtTime(seconds: number): string {
  const date = new Date(seconds * 1000);
  const hh = date.getUTCHours().toString().padStart(2, '0');
  const mm = date.getUTCMinutes().toString().padStart(2, '0');
  const ss = date.getUTCSeconds().toString().padStart(2, '0');
  const ms = date.getUTCMilliseconds().toString().padStart(3, '0');
  return `${hh}:${mm}:${ss},${ms}`;
}

export function generateSrt(segments: TranscriptionSegment[]): string {
  return segments
    .sort((a, b) => a.startTime - b.startTime)
    .map((segment, index) => {
      const startTimeStr = formatSrtTime(segment.startTime);
      const endTimeStr = formatSrtTime(segment.endTime);
      return `${index + 1}\n${startTimeStr} --> ${endTimeStr}\n${segment.text}\n`;
    })
    .join('\n');
}

export function downloadSrt(content: string, filename: string = 'transcription.srt') {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
