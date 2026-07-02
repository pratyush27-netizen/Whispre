import { networkConfig } from "../config/network";
import { useAuthStore } from "../store/useAuthStore";

export type AnalyticsSummary = {
  total_entries: number;
  entries_this_week: number;
  total_searches: number;
  searches_this_week: number;
  failed_searches: number;
  avg_latency_ms: number | null;
};

export type SearchLogEntry = {
  id: string;
  query: string;
  answer: string | null;
  entries_count: number;
  latency_ms: number | null;
  success: boolean;
  error_message: string | null;
  created_at: string;
};

class AnalyticsService {
  private async headers() {
    const token = useAuthStore.getState().token;
    return {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  }

  async getSummary(): Promise<AnalyticsSummary> {
    const res = await fetch(`${networkConfig.restBaseUrl}/api/analytics/summary`, {
      headers: await this.headers(),
    });
    if (!res.ok) throw new Error("Failed to fetch analytics");
    return res.json();
  }

  async getSearchLogs(limit = 20): Promise<SearchLogEntry[]> {
    const res = await fetch(`${networkConfig.restBaseUrl}/api/analytics/search-logs?limit=${limit}`, {
      headers: await this.headers(),
    });
    if (!res.ok) throw new Error("Failed to fetch search logs");
    return res.json();
  }
}

export const analyticsService = new AnalyticsService();
