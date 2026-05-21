import { CloudwaysApiError } from "../types.js";

export interface ToolResult {
  [key: string]: unknown;
  content: Array<{ type: "text"; text: string }>;
  isError?: boolean;
}

export async function jsonResult(work: () => Promise<unknown>): Promise<ToolResult> {
  try {
    const data = await work();
    const text =
      typeof data === "string" ? data : JSON.stringify(data, null, 2);
    return { content: [{ type: "text", text }] };
  } catch (err) {
    return errorResult(err);
  }
}

export function errorResult(err: unknown): ToolResult {
  if (err instanceof CloudwaysApiError) {
    return {
      isError: true,
      content: [
        {
          type: "text",
          text: `Cloudways API ${err.status}: ${
            typeof err.body === "string"
              ? err.body
              : JSON.stringify(err.body, null, 2)
          }`,
        },
      ],
    };
  }
  const message = err instanceof Error ? err.message : String(err);
  return { isError: true, content: [{ type: "text", text: `Error: ${message}` }] };
}
