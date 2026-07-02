import { networkConfig } from "../config/network";
import { useAuthStore } from "../store/useAuthStore";

export type ServerConfig = {
  debug_search: boolean;
};

class ConfigService {
  private cached: ServerConfig | null = null;

  async get(): Promise<ServerConfig> {
    if (this.cached) return this.cached;

    const token = useAuthStore.getState().token;
    if (!token) {
      this.cached = { debug_search: false };
      return this.cached;
    }

    try {
      const res = await fetch(`${networkConfig.restBaseUrl}/api/config`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        this.cached = await res.json();
      }
    } catch {
      // off-line, use defaults
    }

    this.cached ??= { debug_search: false };
    return this.cached;
  }

  invalidate() {
    this.cached = null;
  }
}

export const configService = new ConfigService();
