import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CloudwaysClient } from "../api/client.js";
import { jsonResult } from "./helpers.js";

export function registerServerTools(server: McpServer, client: CloudwaysClient): void {
  server.tool(
    "list_servers",
    "List all Cloudways servers in your account with their basic details (id, label, public_ip, cloud, region, status).",
    {},
    async () =>
      jsonResult(async () => {
        const data = await client.request<{ servers: unknown[] }>("/server");
        return data;
      }),
  );

  server.tool(
    "get_server",
    "Get full details for a single server, including apps, master credentials, region, and resource limits.",
    {
      server_id: z.string().describe("Cloudways server ID"),
    },
    async ({ server_id }) =>
      jsonResult(async () => {
        return client.request("/server", { query: { server_id } });
      }),
  );

  server.tool(
    "launch_server",
    "Provision a new Cloudways server. Use list_available_* helpers (planned) to discover valid cloud/region/instance_type values.",
    {
      cloud: z
        .enum(["do", "vultr", "linode", "aws", "gce"])
        .describe("Cloud provider: do (DigitalOcean), vultr, linode, aws, gce (Google)"),
      region: z.string().describe("Region slug (e.g. 'nyc3', 'lon1')"),
      instance_type: z.string().describe("Instance/plan slug for the chosen cloud"),
      application: z
        .string()
        .describe("Application slug: wordpress, woocommerce, magento, laravel, php, drupal, etc."),
      app_version: z.string().describe("Application version (e.g. '6.4' for WP)"),
      server_label: z.string().describe("Human-readable label for the server"),
      app_label: z.string().describe("Human-readable label for the first app"),
      project_id: z.string().optional().describe("Optional Cloudways project ID to attach the server to"),
    },
    async (args) =>
      jsonResult(async () =>
        client.request("/server", { method: "POST", body: args, form: true }),
      ),
  );

  server.tool(
    "restart_server",
    "Restart a server. Causes downtime — confirm with the user before running on production.",
    { server_id: z.string() },
    async ({ server_id }) =>
      jsonResult(async () =>
        client.request("/server/restart", {
          method: "POST",
          body: { server_id },
          form: true,
        }),
      ),
  );

  server.tool(
    "scale_server",
    "Vertically scale a server to a new instance type. Causes brief downtime. instance_type must be valid for the server's cloud.",
    {
      server_id: z.string(),
      instance_type: z.string().describe("Target instance/plan slug"),
    },
    async ({ server_id, instance_type }) =>
      jsonResult(async () =>
        client.request("/server/scale", {
          method: "POST",
          body: { server_id, instance_type },
          form: true,
        }),
      ),
  );

  server.tool(
    "terminate_server",
    "Permanently terminate a server. DESTRUCTIVE — all apps and data are deleted. Always confirm with the user.",
    { server_id: z.string() },
    async ({ server_id }) =>
      jsonResult(async () =>
        client.request(`/server/${server_id}`, { method: "DELETE" }),
      ),
  );

  server.tool(
    "clone_server",
    "Clone an existing server into a new server (same cloud/region/size). Useful for spinning up staging or DR replicas.",
    {
      server_id: z.string(),
      server_label: z.string(),
    },
    async (args) =>
      jsonResult(async () =>
        client.request("/server/clone", { method: "POST", body: args, form: true }),
      ),
  );

  server.tool(
    "list_snapshots",
    "List server snapshots/backups (Cloudways-managed full-server images).",
    { server_id: z.string() },
    async ({ server_id }) =>
      jsonResult(async () =>
        client.request("/server/snapshot", { query: { server_id } }),
      ),
  );

  server.tool(
    "create_snapshot",
    "Create an on-demand server snapshot. Snapshots count toward storage billing.",
    {
      server_id: z.string(),
      snapshot_label: z.string(),
    },
    async (args) =>
      jsonResult(async () =>
        client.request("/server/snapshot", { method: "POST", body: args, form: true }),
      ),
  );

  server.tool(
    "restore_snapshot",
    "Restore a server from a snapshot. DESTRUCTIVE — current server state is overwritten. Confirm with the user.",
    {
      server_id: z.string(),
      snapshot_id: z.string(),
    },
    async (args) =>
      jsonResult(async () =>
        client.request("/server/snapshot/restore", {
          method: "POST",
          body: args,
          form: true,
        }),
      ),
  );
}
