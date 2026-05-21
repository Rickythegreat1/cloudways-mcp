import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CloudwaysClient } from "../api/client.js";
import { jsonResult } from "./helpers.js";
import { resolveSshCreds } from "../ssh/credentials.js";
import { sshExec } from "../ssh/exec.js";
import { sshReadFile, sshWriteFile } from "../ssh/files.js";

export function registerSshTools(server: McpServer, client: CloudwaysClient): void {
  server.tool(
    "ssh_exec",
    "Run a shell command on the server over SSH. Provide app_id to run as the app's sys_user (recommended for app-scoped ops like wp-cli, composer, artisan, npm). Omit app_id to run as master user.",
    {
      server_id: z.string(),
      app_id: z.string().optional(),
      command: z.string().describe("Shell command to execute (single line; chain with &&)"),
      cwd: z.string().optional().describe("Working directory (defaults to home)"),
      timeout_ms: z.number().int().positive().max(600_000).optional(),
    },
    async ({ server_id, app_id, command, cwd, timeout_ms }) =>
      jsonResult(async () => {
        const creds = await resolveSshCreds(client, server_id, app_id);
        return sshExec(creds, command, { cwd, timeoutMs: timeout_ms });
      }),
  );

  server.tool(
    "ssh_read_file",
    "Read a file from the server over SSH (max 1 MB). For larger files, use ssh_exec with head/tail/grep.",
    {
      server_id: z.string(),
      app_id: z.string().optional(),
      path: z.string().describe("Absolute path on the server"),
    },
    async ({ server_id, app_id, path }) =>
      jsonResult(async () => {
        const creds = await resolveSshCreds(client, server_id, app_id);
        const content = await sshReadFile(creds, path);
        return { path, content };
      }),
  );

  server.tool(
    "ssh_write_file",
    "Write content to a file on the server over SSH (overwrites). Common uses: editing wp-config.php, .htaccess, .env, nginx vhost includes.",
    {
      server_id: z.string(),
      app_id: z.string().optional(),
      path: z.string().describe("Absolute path on the server"),
      content: z.string().describe("Full file content (overwrites any existing file)"),
    },
    async ({ server_id, app_id, path, content }) =>
      jsonResult(async () => {
        const creds = await resolveSshCreds(client, server_id, app_id);
        await sshWriteFile(creds, path, content);
        return { path, bytes_written: Buffer.byteLength(content, "utf8") };
      }),
  );
}
