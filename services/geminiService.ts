
import { GoogleGenAI, Type } from "@google/genai";
import { TranscriptionSegment } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export async function transcribeAudio(audioBase64: string, mimeType: string): Promise<TranscriptionSegment[]> {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        {
          inlineData: {
            mimeType: mimeType,
            data: audioBase64
          }
        },
        {
          text: `Transcribe this audio following these strict formatting rules:
1. Use Traditional Chinese (繁體中文) for all Chinese content.
2. Break the transcription into logical segments based on natural pauses.
3. For each segment's text:
   - Each line should be approximately 12-14 Traditional Chinese characters OR 35-45 English characters.
   - A segment can have at most 2 lines. 
   - Use a single '\\n' to separate lines within a segment if it exceeds one line.
4. IMPORTANT: Ensure startTime and endTime accurately reflect the actual speech duration to allow for silence detection between segments.
5. Provide the output strictly as a JSON array of objects with startTime (seconds), endTime (seconds), and text.`
        }
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              startTime: {
                type: Type.NUMBER,
                description: "Start time in seconds."
              },
              endTime: {
                type: Type.NUMBER,
                description: "End time in seconds."
              },
              text: {
                type: Type.STRING,
                description: "The formatted text (Max 2 lines, specific char counts)."
              }
            },
            required: ["startTime", "endTime", "text"]
          }
        }
      }
    });

    const segmentsRaw = JSON.parse(response.text);
    return segmentsRaw.map((s: any, index: number) => ({
      ...s,
      id: `segment-${Date.now()}-${index}`
    }));
  } catch (error) {
    console.error("Transcription error:", error);
    throw error;
  }
}
