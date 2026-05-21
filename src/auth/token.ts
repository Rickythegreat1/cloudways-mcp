import type { AccessToken, Credentials } from "../types.js";
import { CloudwaysApiError } from "../types.js";

const DEFAULT_API_BASE = "https://api.cloudways.com/api/v1";
const REFRESH_LEEWAY_MS = 60_000;

export class TokenManager {
  private cached: AccessToken | null = null;
  private inflight: Promise<AccessToken> | null = null;

  constructor(
    private readonly creds: Credentials,
    private readonly apiBase: string = DEFAULT_API_BASE,
  ) {}

  async getToken(): Promise<string> {
    if (this.cached && this.cached.expiresAt - Date.now() > REFRESH_LEEWAY_MS) {
      return this.cached.token;
    }
    if (!this.inflight) {
      this.inflight = this.fetchToken().finally(() => {
        this.inflight = null;
      });
    }
    const token = await this.inflight;
    this.cached = token;
    return token.token;
  }

  invalidate(): void {
    this.cached = null;
  }

  private async fetchToken(): Promise<AccessToken> {
    const body = new URLSearchParams({
      email: this.creds.email,
      api_key: this.creds.apiKey,
    });
    const res = await fetch(`${this.apiBase}/oauth/access_token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    });
    if (!res.ok) {
      const text = await res.text();
      throw new CloudwaysApiError(
        `Failed to obtain access token: ${res.status}`,
        res.status,
        text,
      );
    }
    const json = (await res.json()) as {
      access_token: string;
      expires_in: number;
      token_type: string;
    };
    return {
      token: json.access_token,
      expiresAt: Date.now() + json.expires_in * 1000,
    };
  }
}
