import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CloudwaysClient } from "../api/client.js";
import { jsonResult } from "./helpers.js";

export function registerAppTools(server: McpServer, client: CloudwaysClient): void {
  server.tool(
    "list_apps",
    "List all applications across all servers in your account. To get apps for a specific server use get_server instead.",
    {},
    async () =>
      jsonResult(async () => {
        const data = await client.request<{ servers: Array<{ id: string; apps?: unknown[] }> }>(
          "/server",
        );
        const apps = (data.servers ?? []).flatMap((s) =>
          (s.apps ?? []).map((app) => ({ ...(app as object), server_id: s.id })),
        );
        return { apps };
      }),
  );

  server.tool(
    "get_app",
    "Get details for a single app on a server (domains, ssh creds, php version, webroot, etc.).",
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
        );
        if (!app) throw new Error(`App ${app_id} not found on server ${server_id}`);
        return app;
      }),
  );

  server.tool(
    "create_app",
    "Add a new application to an existing server.",
    {
      server_id: z.string(),
      application: z.string().describe("Application slug: wordpress, woocommerce, magento, laravel, php, etc."),
      app_label: z.string(),
    },
    async (args) =>
      jsonResult(async () =>
        client.request("/app", { method: "POST", body: args, form: true }),
      ),
  );

  server.tool(
    "clone_app",
    "Clone an existing app on the same server, with a new label.",
    {
      server_id: z.string(),
      app_id: z.string(),
      app_label: z.string(),
    },
    async (args) =>
      jsonResult(async () =>
        client.request("/app/clone", { method: "POST", body: args, form: true }),
      ),
  );

  server.tool(
    "delete_app",
    "Permanently delete an app. Destructive — confirm with the user before running.",
    {
      server_id: z.string(),
      app_id: z.string(),
    },
    async ({ server_id, app_id }) =>
      jsonResult(async () =>
        client.request(`/app/${app_id}`, {
          method: "DELETE",
          query: { server_id },
        }),
      ),
  );

  server.tool(
    "restart_app",
    "Restart app-level services (Apache/Nginx vhost + PHP-FPM pool) without restarting the whole server.",
    {
      server_id: z.string(),
      app_id: z.string(),
    },
    async (args) =>
      jsonResult(async () =>
        client.request("/app/manage/restart", {
          method: "POST",
          body: args,
          form: true,
        }),
      ),
  );

  server.tool(
    "set_php_version",
    "Change the PHP version used by an app. Allowed values depend on the server (see list_packages).",
    {
      server_id: z.string(),
      app_id: z.string(),
      php_version: z.string().describe("e.g. '8.2', '8.3', '8.4'"),
    },
    async (args) =>
      jsonResult(async () =>
        client.request("/app/manage/php_version", {
          method: "POST",
          body: args,
          form: true,
        }),
      ),
  );

  server.tool(
    "update_webroot",
    "Change the webroot subdirectory for an app (e.g. set to 'public' for Laravel).",
    {
      server_id: z.string(),
      app_id: z.string(),
      webroot: z.string().describe("Subdirectory under public_html (empty = public_html itself)"),
    },
    async (args) =>
      jsonResult(async () =>
        client.request("/app/manage/webroot", {
          method: "POST",
          body: args,
          form: true,
        }),
      ),
  );

  server.tool(
    "set_php_fpm_settings",
    "Tune PHP-FPM settings for an app (memory_limit, max_execution_time, upload_max_filesize, max_input_vars).",
    {
      server_id: z.string(),
      app_id: z.string(),
      memory_limit: z.string().optional().describe("e.g. '256M'"),
      max_execution_time: z.number().int().optional().describe("seconds"),
      upload_max_filesize: z.string().optional().describe("e.g. '64M'"),
      max_input_vars: z.number().int().optional(),
    },
    async (args) =>
      jsonResult(async () =>
        client.request("/app/manage/fpm_settings", {
          method: "POST",
          body: args,
          form: true,
        }),
      ),
  );

  server.tool(
    "toggle_app_cache",
    "Enable or disable Varnish caching for an app at the application level.",
    {
      server_id: z.string(),
      app_id: z.string(),
      enable: z.boolean(),
    },
    async ({ server_id, app_id, enable }) =>
      jsonResult(async () =>
        client.request("/app/manage/varnish_app", {
          method: "POST",
          body: { server_id, app_id, varnish_app: enable ? "enable" : "disable" },
          form: true,
        }),
      ),
  );

  server.tool(
    "purge_varnish",
    "Purge the Varnish cache for an app (force re-fetch of all cached pages).",
    {
      server_id: z.string(),
      app_id: z.string(),
    },
    async (args) =>
      jsonResult(async () =>
        client.request("/app/manage/varnish_purge", {
          method: "POST",
          body: args,
          form: true,
        }),
      ),
  );
}
