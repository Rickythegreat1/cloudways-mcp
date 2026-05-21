import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CloudwaysClient } from "../api/client.js";
import { jsonResult } from "./helpers.js";

export function registerDatabaseTools(server: McpServer, client: CloudwaysClient): void {
  server.tool(
    "get_db_credentials",
    "Get the MySQL database name, username, and password for an app. Use with caution — credentials are sensitive.",
    {
      server_id: z.string(),
      app_id: z.string(),
    },
    async (args) =>
      jsonResult(async () =>
        client.request("/app/creds", { query: args }),
      ),
  );

  server.tool(
    "change_db_password",
    "Rotate the MySQL password for an app's database user.",
    {
      server_id: z.string(),
      app_id: z.string(),
      password: z.string().min(8).describe("New MySQL password (min 8 chars; use a strong random value)"),
    },
    async (args) =>
      jsonResult(async () =>
        client.request("/app/creds", {
          method: "POST",
          body: args,
          form: true,
        }),
      ),
  );

  server.tool(
    "db_backup_now",
    "Trigger an on-demand database-only backup for an app. Faster than backup_now (which includes files).",
    {
      server_id: z.string(),
      app_id: z.string(),
    },
    async (args) =>
      jsonResult(async () =>
        client.request("/app/manage/takeBackup", {
          method: "POST",
          body: { ...args, only_db: 1 },
          form: true,
        }),
      ),
  );

  server.tool(
    "list_databases",
    "List databases on a server (across all apps).",
    {
      server_id: z.string(),
    },
    async ({ server_id }) =>
      jsonResult(async () => {
        const data = await client.request<{
          server: { apps?: Array<Record<string, unknown>> };
        }>("/server", { query: { server_id } });
        return (data.server.apps ?? []).map((a) => ({
          app_id: a.id,
          db_name: a.mysql_db_name,
          db_user: a.mysql_user,
          app_label: a.label,
        }));
      }),
  );
}
