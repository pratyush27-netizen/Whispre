import { networkConfig } from "../config/network";
import { useAuthStore } from "../store/useAuthStore";

export type SearchResultEntry = {
  id: string;
  entry_date: string;
  transcription: string | null;
  translation: string | null;
  ai_summary: string | null;
  mood: string | null;
  tags: string[] | null;
  language_code: string;
  language_name: string | null;
  status: string;
  created_at: string | null;
  relevance_score?: number;
};

export type SearchResponse = {
  answer: string;
  entries: SearchResultEntry[];
  context: string;
  prompt: string;
};

class SearchService {
  async search(query: string): Promise<SearchResponse> {
    const token = useAuthStore.getState().token;
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (token) headers["Authorization"] = `Bearer ${token}`;

    const res = await fetch(`${networkConfig.restBaseUrl}/api/search`, {
      method: "POST",
      headers,
      body: JSON.stringify({ query }),
    });
    if (!res.ok) {
      const msg = await res.text();
      throw new Error(msg || "Search failed");
    }
    return res.json();
  }
}

export const searchService = new SearchService();
