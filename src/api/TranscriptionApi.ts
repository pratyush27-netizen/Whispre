export type TranscriptionResponse = {
  text: string;
  confidence?: number;
};

export class TranscriptionApi {
  async transcribeAudio(rawPcm: ArrayBuffer): Promise<TranscriptionResponse> {
    // Placeholder for backend transcription API.
    return {
      text: "Your words are being transformed into journal memory.",
      confidence: 0.98,
    };
  }
}
