import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CloudwaysClient } from "../api/client.js";
import { jsonResult } from "./helpers.js";

const WhitelistService = z.enum(["ssh", "sftp", "mysql"]);

export function registerSecurityTools(server: McpServer, client: CloudwaysClient): void {
  server.tool(
    "list_whitelisted_ips",
    "List the IP whitelist for SSH/SFTP/MySQL on a server.",
    {
      server_id: z.string(),
    },
    async ({ server_id }) =>
      jsonResult(async () =>
        client.request("/security/whitelisted", { query: { server_id } }),
      ),
  );

  server.tool(
    "whitelist_ip",
    "Add an IP (or CIDR) to the SSH/SFTP/MySQL whitelist for a server.",
    {
      server_id: z.string(),
      service: WhitelistService,
      ip: z.string().describe("IP address or CIDR range to whitelist"),
    },
    async ({ server_id, service, ip }) =>
      jsonResult(async () =>
        client.request("/security/whitelisted", {
          method: "POST",
          body: { server_id, tool: service, ip },
          form: true,
        }),
      ),
  );

  server.tool(
    "unwhitelist_ip",
    "Remove an IP from the SSH/SFTP/MySQL whitelist for a server.",
    {
      server_id: z.string(),
      service: WhitelistService,
      ip: z.string(),
    },
    async ({ server_id, service, ip }) =>
      jsonResult(async () =>
        client.request("/security/whitelisted", {
          method: "DELETE",
          query: { server_id, tool: service, ip },
        }),
      ),
  );

  server.tool(
    "list_ssh_keys",
    "List SSH keys attached to a server.",
    {
      server_id: z.string(),
    },
    async ({ server_id }) =>
      jsonResult(async () =>
        client.request("/ssh_keys", { query: { server_id } }),
      ),
  );

  server.tool(
    "add_ssh_key",
    "Attach a public SSH key to a server (master or app-scoped).",
    {
      server_id: z.string(),
      app_id: z.string().optional().describe("If set, key is added to the app sys_user, not master"),
      ssh_key_name: z.string(),
      ssh_key: z.string().describe("Public key content (ssh-ed25519/ssh-rsa ...)"),
    },
    async (args) =>
      jsonResult(async () =>
        client.request("/ssh_keys", { method: "POST", body: args, form: true }),
      ),
  );

  server.tool(
    "delete_ssh_key",
    "Remove an SSH key from a server by ssh_key_id.",
    {
      server_id: z.string(),
      ssh_key_id: z.string(),
    },
    async (args) =>
      jsonResult(async () =>
        client.request("/ssh_keys", { method: "DELETE", query: args }),
      ),
  );
}
