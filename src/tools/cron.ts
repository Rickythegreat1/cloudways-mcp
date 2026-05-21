import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CloudwaysClient } from "../api/client.js";
import { jsonResult } from "./helpers.js";

export function registerCronTools(server: McpServer, client: CloudwaysClient): void {
  server.tool(
    "list_cron",
    "List the crontab for an app.",
    {
      server_id: z.string(),
      app_id: z.string(),
    },
    async (args) =>
      jsonResult(async () =>
        client.request("/app/cronList", { query: args }),
      ),
  );

  server.tool(
    "set_cron",
    "Replace the full crontab for an app. Provide the complete crontab text — existing entries are overwritten.",
    {
      server_id: z.string(),
      app_id: z.string(),
      cron: z
        .string()
        .describe("Full crontab content, one entry per line (e.g. '*/15 * * * * /usr/bin/wp cron event run --due-now')"),
    },
    async ({ server_id, app_id, cron }) =>
      jsonResult(async () =>
        client.request("/app/cron", {
          method: "POST",
          body: { server_id, app_id, cron_data: Buffer.from(cron).toString("base64") },
          form: true,
        }),
      ),
  );
}
