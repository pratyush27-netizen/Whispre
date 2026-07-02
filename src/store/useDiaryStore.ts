import { create } from "zustand";

export type DiaryEntry = {
  id: string;
  date: string;
  transcription: string;
  translation?: string;
  languageCode?: string;
  languageName?: string;
  AI_summary: string;
  mood: "calm" | "reflective" | "grounded" | "thoughtful" | string;
  status?: "processing" | "completed" | "failed";
  errorMessage?: string;
};

export type DiaryState = {
  diaries: DiaryEntry[];
  isRecording: boolean;
  partialTranscript: string;
  partialTranslation: string;
  startRecording: () => void;
  stopRecording: () => void;
  setPartialTranscript: (value: string) => void;
  setPartialTranslation: (value: string) => void;
  addEntry: (entry: DiaryEntry) => void;
  setEntries: (entries: DiaryEntry[]) => void;
  completeEntry: (id: string, values: Pick<DiaryEntry, "transcription"> & Partial<DiaryEntry>) => void;
  failEntry: (id: string, errorMessage: string) => void;
};

export const useDiaryStore = create<DiaryState>((set) => ({
  diaries: [],
  isRecording: false,
  partialTranscript: "",
  partialTranslation: "",
  startRecording: () =>
    set(() => ({
      isRecording: true,
      partialTranscript: "",
      partialTranslation: "",
    })),
  stopRecording: () => set(() => ({ isRecording: false })),
  setPartialTranscript: (value) => set(() => ({ partialTranscript: value })),
  setPartialTranslation: (value) => set(() => ({ partialTranslation: value })),
  addEntry: (entry) => set((state) => ({ diaries: [entry, ...state.diaries] })),
  setEntries: (entries) => set({ diaries: entries }),
  completeEntry: (id, values) =>
    set((state) => ({
      diaries: state.diaries.map((entry) =>
        entry.id === id
          ? {
              ...entry,
              ...values,
              status: "completed",
              errorMessage: undefined,
            }
          : entry,
      ),
    })),
  failEntry: (id, errorMessage) =>
    set((state) => ({
      diaries: state.diaries.map((entry) =>
        entry.id === id
          ? {
              ...entry,
              status: "failed",
              errorMessage,
            }
          : entry,
      ),
    })),
}));
