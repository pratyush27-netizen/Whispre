import { networkConfig } from "../config/network";

export type AuthTokens = {
  access_token: string;
  token_type: string;
};

export type UserInfo = {
  id: string;
  email: string;
  display_name: string | null;
  created_at: string;
};

type LoginResponse = AuthTokens & { user: UserInfo };
type RegisterResponse = AuthTokens & { user: UserInfo };

class AuthService {
  private baseUrl = networkConfig.restBaseUrl;

  async register(email: string, password: string, displayName?: string): Promise<LoginResponse> {
    const res = await fetch(`${this.baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, display_name: displayName || null }),
    });
    if (!res.ok) {
      const msg = await res.text();
      throw new Error(msg || "Registration failed");
    }
    return res.json();
  }

  async login(email: string, password: string): Promise<LoginResponse> {
    const res = await fetch(`${this.baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) {
      const msg = await res.text();
      throw new Error(msg || "Login failed");
    }
    return res.json();
  }

  async getMe(token: string): Promise<UserInfo> {
    const res = await fetch(`${this.baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error("Session expired");
    return res.json();
  }
}

export const authService = new AuthService();
