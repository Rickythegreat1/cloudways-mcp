import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CloudwaysClient } from "../api/client.js";
import { jsonResult } from "./helpers.js";

export function registerBackupTools(server: McpServer, client: CloudwaysClient): void {
  server.tool(
    "backup_now",
    "Trigger an on-demand backup of an app. Returns the operation id you can poll for completion.",
    {
      server_id: z.string(),
      app_id: z.string(),
    },
    async (args) =>
      jsonResult(async () =>
        client.request("/app/manage/takeBackup", {
          method: "POST",
          body: args,
          form: true,
        }),
      ),
  );

  server.tool(
    "list_backups",
    "List available backups for an app (with timestamps and sizes).",
    {
      server_id: z.string(),
      app_id: z.string(),
    },
    async (args) =>
      jsonResult(async () =>
        client.request("/app/manage/backup", { query: args }),
      ),
  );

  server.tool(
    "restore_backup",
    "Restore an app from a previous backup. DESTRUCTIVE — current files and DB are overwritten. Confirm with the user.",
    {
      server_id: z.string(),
      app_id: z.string(),
      backup_time: z.string().describe("Timestamp identifying the backup (from list_backups)"),
    },
    async (args) =>
      jsonResult(async () =>
        client.request("/app/manage/restore", {
          method: "POST",
          body: args,
          form: true,
        }),
      ),
  );

  server.tool(
    "set_backup_frequency",
    "Configure automatic backup frequency and retention for an app.",
    {
      server_id: z.string(),
      app_id: z.string(),
      frequency: z
        .enum(["hourly", "6_hourly", "12_hourly", "daily", "weekly", "monthly"])
        .describe("Backup cadence"),
      retention_days: z.number().int().min(1).max(90).default(7),
      local_backups: z.boolean().default(false).describe("Also keep a copy on the server (uses disk)"),
    },
    async (args) =>
      jsonResult(async () =>
        client.request("/app/manage/backup_settings", {
          method: "POST",
          body: args,
          form: true,
        }),
      ),
  );
}
