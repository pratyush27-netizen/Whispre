import { networkConfig } from "../config/network";
import { useAuthStore } from "../store/useAuthStore";

export type EntryDTO = {
  id: string;
  status: string;
  transcription: string | null;
  translation: string | null;
  language_code: string;
  language_name: string | null;
  ai_summary: string | null;
  mood: string | null;
  tags: string[] | null;
  error_message: string | null;
  duration_seconds: number | null;
  entry_date: string;
  created_at: string;
  updated_at: string;
};

export type EntryListResponse = {
  entries: EntryDTO[];
  total: number;
  page: number;
  limit: number;
};

class EntryService {
  async listEntries(page = 1, limit = 50): Promise<EntryListResponse> {
    const token = useAuthStore.getState().token;
    const headers: Record<string, string> = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;

    const res = await fetch(
      `${networkConfig.restBaseUrl}/api/entries?page=${page}&limit=${limit}`,
      { headers },
    );
    if (!res.ok) throw new Error("Failed to fetch entries");
    return res.json();
  }
}

export const entryService = new EntryService();
