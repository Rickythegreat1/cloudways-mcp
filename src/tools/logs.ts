import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CloudwaysClient } from "../api/client.js";
import { jsonResult } from "./helpers.js";
import { resolveSshCreds } from "../ssh/credentials.js";
import { sshExec } from "../ssh/exec.js";

const LogKind = z.enum([
  "apache_access",
  "apache_error",
  "nginx_access",
  "nginx_error",
  "php_error",
  "mysql_slow",
]);

function logPath(kind: z.infer<typeof LogKind>, appSysUser?: string): string {
  switch (kind) {
    case "apache_access":
      return appSysUser
        ? `/home/master/applications/${appSysUser}/logs/apache_*.access.log`
        : "/var/log/apache2/access.log";
    case "apache_error":
      return appSysUser
        ? `/home/master/applications/${appSysUser}/logs/apache_*.error.log`
        : "/var/log/apache2/error.log";
    case "nginx_access":
      return appSysUser
        ? `/home/master/applications/${appSysUser}/logs/nginx_*.access.log`
        : "/var/log/nginx/access.log";
    case "nginx_error":
      return appSysUser
        ? `/home/master/applications/${appSysUser}/logs/nginx_*.error.log`
        : "/var/log/nginx/error.log";
    case "php_error":
      return appSysUser
        ? `/home/master/applications/${appSysUser}/logs/php-app.error.log`
        : "/var/log/php-fpm.log";
    case "mysql_slow":
      return "/var/log/mysql/mysql-slow.log";
  }
}

export function registerLogTools(server: McpServer, client: CloudwaysClient): void {
  server.tool(
    "tail_log",
    "Tail the last N lines of a server or app log file. Use for quick error inspection.",
    {
      server_id: z.string(),
      app_id: z.string().optional().describe("If set, reads the app-scoped log; otherwise the server-wide log."),
      kind: LogKind,
      lines: z.number().int().positive().max(2000).default(100),
    },
    async ({ server_id, app_id, kind, lines }) =>
      jsonResult(async () => {
        const creds = await resolveSshCreds(client, server_id, app_id);
        const path = logPath(kind, app_id ? creds.username : undefined);
        const cmd = `for f in ${path}; do [ -f "$f" ] && echo "==> $f <==" && tail -n ${lines} "$f"; done`;
        const result = await sshExec(creds, cmd);
        return { kind, lines, path, output: result.stdout, stderr: result.stderr };
      }),
  );

  server.tool(
    "grep_log",
    "Search a server or app log file for a pattern. Returns matching lines with surrounding context.",
    {
      server_id: z.string(),
      app_id: z.string().optional(),
      kind: LogKind,
      pattern: z.string().describe("Pattern to grep for (extended regex)"),
      context: z.number().int().min(0).max(10).default(2).describe("Lines of context around each match"),
      max_matches: z.number().int().positive().max(500).default(100),
    },
    async ({ server_id, app_id, kind, pattern, context, max_matches }) =>
      jsonResult(async () => {
        const creds = await resolveSshCreds(client, server_id, app_id);
        const path = logPath(kind, app_id ? creds.username : undefined);
        const escaped = pattern.replace(/'/g, "'\\''");
        const cmd = `for f in ${path}; do [ -f "$f" ] && grep -E -C ${context} -m ${max_matches} -- '${escaped}' "$f" | head -n $((${max_matches} * (1 + ${context} * 2))); done`;
        const result = await sshExec(creds, cmd);
        return { kind, pattern, path, matches: result.stdout, stderr: result.stderr };
      }),
  );
}
