import { networkConfig } from "../config/network";
import type { RecordingUpload } from "./AudioStreamService";
import { useAuthStore } from "../store/useAuthStore";
import { useDiaryStore } from "../store/useDiaryStore";

type TranscriptionMessage = {
  transcript?: string;
  translation?: string;
  languageCode?: string;
  languageName?: string;
  error?: string;
};

const TRANSCRIPTION_TIMEOUT_MS = 180000;

class TranscriptionJobService {
  async start(entryId: string, recordingUpload: RecordingUpload) {
    const controller = new AbortController();
    const timeout = setTimeout(() => {
      controller.abort();
    }, TRANSCRIPTION_TIMEOUT_MS);

    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      const token = useAuthStore.getState().token;
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      const response = await fetch(`${networkConfig.restBaseUrl}/transcribe`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          data: recordingUpload.data,
          format: recordingUpload.format,
        }),
        signal: controller.signal,
      });

      const message = (await response.json()) as TranscriptionMessage;
      if (!response.ok || message.error) {
        throw new Error(message.error || "Transcription request failed.");
      }

      const transcript = message.transcript?.trim();
      if (!transcript) {
        throw new Error("Transcription returned empty text. Try speaking louder.");
      }

      useDiaryStore.getState().completeEntry(entryId, {
        transcription: transcript,
        translation: message.translation?.trim() || undefined,
        languageCode: message.languageCode,
        languageName: message.languageName,
        AI_summary:
          "A reflective journal entry created during a calm recording session.",
      });
    } catch (error) {
      const message =
        error instanceof Error && error.name === "AbortError"
          ? "Transcription timed out. Please try again."
          : error instanceof Error
            ? error.message
            : "Transcription failed. Please try again.";

      useDiaryStore.getState().failEntry(entryId, message);
    } finally {
      clearTimeout(timeout);
    }
  }
}

export const transcriptionJobService = new TranscriptionJobService();
