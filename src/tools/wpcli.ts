import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CloudwaysClient } from "../api/client.js";
import { jsonResult } from "./helpers.js";
import { resolveSshCreds } from "../ssh/credentials.js";
import { sshExec } from "../ssh/exec.js";

const WP_PATH_HINT =
  "wp-cli runs from the app's public_html (webroot). app_id is required.";

export function registerWpCliTools(server: McpServer, client: CloudwaysClient): void {
  server.tool(
    "wp_cli",
    `Run a wp-cli subcommand on a WordPress app. ${WP_PATH_HINT} Example: 'plugin list --format=json'.`,
    {
      server_id: z.string(),
      app_id: z.string(),
      command: z
        .string()
        .describe("wp-cli subcommand without the 'wp' prefix, e.g. 'plugin update --all'"),
    },
    async ({ server_id, app_id, command }) =>
      jsonResult(async () => {
        const creds = await resolveSshCreds(client, server_id, app_id);
        const cwd = `/home/master/applications/${creds.username}/public_html`;
        const result = await sshExec(creds, `wp ${command} --no-color`, { cwd });
        return result;
      }),
  );

  server.tool(
    "wp_search_replace",
    `Run a wp-cli search-replace across the WordPress database. Always use --dry-run first; this tool runs it for real. ${WP_PATH_HINT}`,
    {
      server_id: z.string(),
      app_id: z.string(),
      from: z.string().describe("String to search for (typically old URL)"),
      to: z.string().describe("Replacement string (typically new URL)"),
      dry_run: z.boolean().default(true).describe("If true, only report would-be changes; nothing is written"),
    },
    async ({ server_id, app_id, from, to, dry_run }) =>
      jsonResult(async () => {
        const creds = await resolveSshCreds(client, server_id, app_id);
        const cwd = `/home/master/applications/${creds.username}/public_html`;
        const flag = dry_run ? "--dry-run" : "";
        const cmd = `wp search-replace ${shellArg(from)} ${shellArg(to)} ${flag} --skip-columns=guid --no-color`;
        return sshExec(creds, cmd, { cwd });
      }),
  );
}

function shellArg(value: string): string {
  return `'${value.replace(/'/g, "'\\''")}'`;
}
