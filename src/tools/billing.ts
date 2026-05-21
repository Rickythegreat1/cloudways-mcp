import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CloudwaysClient } from "../api/client.js";
import { jsonResult } from "./helpers.js";

export function registerBillingTools(server: McpServer, client: CloudwaysClient): void {
  server.tool(
    "get_account",
    "Get account info: balance, plan, billing email, current month usage.",
    {},
    async () => jsonResult(async () => client.request("/account")),
  );

  server.tool(
    "list_invoices",
    "List past invoices with amounts, status, and download URLs.",
    {},
    async () => jsonResult(async () => client.request("/invoice")),
  );

  server.tool(
    "list_addons",
    "List Cloudways add-ons (CloudwaysCDN, SafeUpdates, etc.) and their enabled/disabled status.",
    {},
    async () => jsonResult(async () => client.request("/addon")),
  );

  server.tool(
    "toggle_addon",
    "Enable or disable a Cloudways add-on for the account or a specific app.",
    {
      addon_id: z.string().describe("Add-on ID from list_addons"),
      enable: z.boolean(),
      app_id: z.string().optional().describe("If the add-on is app-scoped (e.g. CloudwaysCDN)"),
    },
    async ({ addon_id, enable, app_id }) =>
      jsonResult(async () =>
        client.request(enable ? "/addon/activate" : "/addon/deactivate", {
          method: "POST",
          body: app_id ? { addon_id, app_id } : { addon_id },
          form: true,
        }),
      ),
  );
}
