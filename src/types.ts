export interface Credentials {
  email: string;
  apiKey: string;
}

export interface CloudwaysConfig extends Credentials {
  apiBase?: string;
}

export interface AccessToken {
  token: string;
  expiresAt: number;
}

export interface ApiError {
  error: string;
  message?: string;
  status: number;
}

export class CloudwaysApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public body?: unknown,
  ) {
    super(message);
    this.name = "CloudwaysApiError";
  }
}

export type RequestMethod = "GET" | "POST" | "PUT" | "DELETE";

export interface RequestOptions {
  method?: RequestMethod;
  query?: Record<string, string | number | boolean | undefined>;
  body?: Record<string, unknown> | URLSearchParams;
  /** Send body as application/x-www-form-urlencoded instead of JSON. Cloudways v1 expects form for many writes. */
  form?: boolean;
}
