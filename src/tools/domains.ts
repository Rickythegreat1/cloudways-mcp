import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CloudwaysClient } from "../api/client.js";
import { jsonResult } from "./helpers.js";

export function registerDomainTools(server: McpServer, client: CloudwaysClient): void {
  server.tool(
    "add_domain",
    "Add a domain (or alias) to an app. Set primary=true to make this the app's primary domain.",
    {
      server_id: z.string(),
      app_id: z.string(),
      domain: z.string().describe("Domain or subdomain to add (no scheme)"),
      primary: z.boolean().optional().describe("Make this the primary domain (default: false)"),
    },
    async ({ server_id, app_id, domain, primary }) =>
      jsonResult(async () => {
        if (primary) {
          return client.request("/app/manage/cname", {
            method: "POST",
            body: { server_id, app_id, cname: domain },
            form: true,
          });
        }
        return client.request("/app/manage/aliases", {
          method: "POST",
          body: { server_id, app_id, aliases: domain },
          form: true,
        });
      }),
  );

  server.tool(
    "list_domains",
    "List the primary domain and all aliases for an app.",
    {
      server_id: z.string(),
      app_id: z.string(),
    },
    async ({ server_id, app_id }) =>
      jsonResult(async () => {
        const data = await client.request<{
          server: { apps?: Array<Record<string, unknown>> };
        }>("/server", { query: { server_id } });
        const app = (data.server.apps ?? []).find(
          (a) => String((a as { id?: unknown }).id) === String(app_id),
        ) as Record<string, unknown> | undefined;
        if (!app) throw new Error(`App ${app_id} not found on server ${server_id}`);
        return {
          primary: app.cname ?? app.app_fqdn ?? null,
          aliases: app.aliases ?? [],
        };
      }),
  );

  server.tool(
    "remove_domain",
    "Remove a domain alias from an app. The primary domain cannot be removed (replace it via add_domain with primary=true first).",
    {
      server_id: z.string(),
      app_id: z.string(),
      domain: z.string(),
    },
    async (args) =>
      jsonResult(async () =>
        client.request("/app/manage/aliases", {
          method: "DELETE",
          query: args,
        }),
      ),
  );
}
