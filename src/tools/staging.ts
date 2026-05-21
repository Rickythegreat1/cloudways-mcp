import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CloudwaysClient } from "../api/client.js";
import { jsonResult } from "./helpers.js";

export function registerStagingTools(server: McpServer, client: CloudwaysClient): void {
  server.tool(
    "create_staging",
    "Clone a production app into a staging environment on the same or a different server.",
    {
      server_id: z.string().describe("Source (production) server ID"),
      app_id: z.string().describe("Source (production) app ID"),
      target_server_id: z.string().optional().describe("Destination server (defaults to same server)"),
      app_label: z.string().describe("Label for the staging app"),
    },
    async ({ server_id, app_id, target_server_id, app_label }) =>
      jsonResult(async () =>
        client.request("/staging", {
          method: "POST",
          body: {
            server_id,
            app_id,
            target_server_id: target_server_id ?? server_id,
            app_label,
          },
          form: true,
        }),
      ),
  );

  server.tool(
    "push_to_live",
    "Push changes from staging to the live (production) app. Destructive on live — confirm with the user.",
    {
      server_id: z.string().describe("Staging server ID"),
      app_id: z.string().describe("Staging app ID"),
      live_server_id: z.string(),
      live_app_id: z.string(),
      push_files: z.boolean().default(true),
      push_db: z.boolean().default(true),
    },
    async (args) =>
      jsonResult(async () =>
        client.request("/app/staging/push", {
          method: "POST",
          body: args,
          form: true,
        }),
      ),
  );

  server.tool(
    "pull_from_live",
    "Pull files and/or database from live to staging (refresh staging with current prod state).",
    {
      server_id: z.string().describe("Staging server ID"),
      app_id: z.string().describe("Staging app ID"),
      live_server_id: z.string(),
      live_app_id: z.string(),
      pull_files: z.boolean().default(true),
      pull_db: z.boolean().default(true),
    },
    async (args) =>
      jsonResult(async () =>
        client.request("/app/staging/pull", {
          method: "POST",
          body: args,
          form: true,
        }),
      ),
  );
}
