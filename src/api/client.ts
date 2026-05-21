import type { CloudwaysConfig, RequestOptions } from "../types.js";
import { CloudwaysApiError } from "../types.js";
import { TokenManager } from "../auth/token.js";

const DEFAULT_API_BASE = "https://api.cloudways.com/api/v1";

export class CloudwaysClient {
  private readonly apiBase: string;
  private readonly tokens: TokenManager;

  constructor(config: CloudwaysConfig) {
    this.apiBase = config.apiBase ?? DEFAULT_API_BASE;
    this.tokens = new TokenManager(
      { email: config.email, apiKey: config.apiKey },
      this.apiBase,
    );
  }

  async request<T = unknown>(path: string, opts: RequestOptions = {}): Promise<T> {
    return this.doRequest<T>(path, opts, false);
  }

  private async doRequest<T>(
    path: string,
    opts: RequestOptions,
    isRetry: boolean,
  ): Promise<T> {
    const token = await this.tokens.getToken();
    const url = this.buildUrl(path, opts.query);
    const { headers, body } = this.buildBody(opts, token);

    const res = await fetch(url, {
      method: opts.method ?? "GET",
      headers,
      body,
    });

    if (res.status === 401 && !isRetry) {
      this.tokens.invalidate();
      return this.doRequest<T>(path, opts, true);
    }

    const text = await res.text();
    const parsed = text ? safeJson(text) : null;

    if (!res.ok) {
      throw new CloudwaysApiError(
        `Cloudways API ${res.status} on ${opts.method ?? "GET"} ${path}`,
        res.status,
        parsed ?? text,
      );
    }

    return (parsed ?? {}) as T;
  }

  private buildUrl(path: string, query?: RequestOptions["query"]): string {
    const url = new URL(path.startsWith("/") ? path.slice(1) : path, `${this.apiBase}/`);
    if (query) {
      for (const [key, value] of Object.entries(query)) {
        if (value !== undefined && value !== null) {
          url.searchParams.set(key, String(value));
        }
      }
    }
    return url.toString();
  }

  private buildBody(
    opts: RequestOptions,
    token: string,
  ): { headers: Record<string, string>; body: string | URLSearchParams | undefined } {
    const headers: Record<string, string> = {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    };

    if (!opts.body || opts.method === "GET" || opts.method === undefined) {
      return { headers, body: undefined };
    }

    if (opts.body instanceof URLSearchParams) {
      headers["Content-Type"] = "application/x-www-form-urlencoded";
      return { headers, body: opts.body };
    }

    if (opts.form) {
      const form = new URLSearchParams();
      for (const [key, value] of Object.entries(opts.body)) {
        if (value !== undefined && value !== null) {
          form.set(key, typeof value === "string" ? value : JSON.stringify(value));
        }
      }
      headers["Content-Type"] = "application/x-www-form-urlencoded";
      return { headers, body: form };
    }

    headers["Content-Type"] = "application/json";
    return { headers, body: JSON.stringify(opts.body) };
  }
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}
