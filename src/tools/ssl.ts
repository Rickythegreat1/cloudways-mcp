import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CloudwaysClient } from "../api/client.js";
import { jsonResult } from "./helpers.js";

export function registerSslTools(server: McpServer, client: CloudwaysClient): void {
  server.tool(
    "install_letsencrypt",
    "Install a free Let's Encrypt SSL certificate on an app. Domains must already point to the server's public IP via DNS.",
    {
      server_id: z.string(),
      app_id: z.string(),
      ssl_email: z.string().email().describe("Email for Let's Encrypt account / expiry notifications"),
      ssl_domains: z
        .array(z.string())
        .describe("Domains to include on the cert (must already resolve to the server)"),
      wild_card: z.boolean().optional().describe("Request a wildcard cert (requires DNS challenge)"),
    },
    async ({ server_id, app_id, ssl_email, ssl_domains, wild_card }) =>
      jsonResult(async () =>
        client.request("/security/lets_encrypt_install", {
          method: "POST",
          body: {
            server_id,
            app_id,
            ssl_email,
            ssl_domains: ssl_domains.join(","),
            wild_card: wild_card ? 1 : 0,
          },
          form: true,
        }),
      ),
  );

  server.tool(
    "check_ssl_expiry",
    "Check the SSL certificate status and expiry date for an app.",
    {
      server_id: z.string(),
      app_id: z.string(),
    },
    async (args) =>
      jsonResult(async () =>
        client.request("/app/ssl_info", { query: args }),
      ),
  );

  server.tool(
    "force_https",
    "Toggle the force-HTTPS redirect on an app. When enabled, HTTP requests 301 to HTTPS.",
    {
      server_id: z.string(),
      app_id: z.string(),
      enable: z.boolean(),
    },
    async ({ server_id, app_id, enable }) =>
      jsonResult(async () =>
        client.request("/app/manage/enforce_https", {
          method: "POST",
          body: { server_id, app_id, enforce_https: enable ? 1 : 0 },
          form: true,
        }),
      ),
  );

  server.tool(
    "install_custom_ssl",
    "Install a customer-supplied SSL certificate (PEM-encoded). Use for paid/EV certs that aren't Let's Encrypt.",
    {
      server_id: z.string(),
      app_id: z.string(),
      ssl_crt: z.string().describe("PEM-encoded certificate (including any intermediates concatenated)"),
      ssl_key: z.string().describe("PEM-encoded private key"),
    },
    async (args) =>
      jsonResult(async () =>
        client.request("/security/ssl", {
          method: "POST",
          body: args,
          form: true,
        }),
      ),
  );

  server.tool(
    "delete_ssl",
    "Remove the installed SSL certificate from an app. The site will fall back to HTTP unless another cert is present.",
    {
      server_id: z.string(),
      app_id: z.string(),
    },
    async (args) =>
      jsonResult(async () =>
        client.request("/security/ssl", {
          method: "DELETE",
          query: args,
        }),
      ),
  );

  server.tool(
    "renew_letsencrypt",
    "Manually trigger renewal of a Let's Encrypt certificate (normally auto-renewed by Cloudways).",
    {
      server_id: z.string(),
      app_id: z.string(),
    },
    async (args) =>
      jsonResult(async () =>
        client.request("/security/lets_encrypt_renew", {
          method: "POST",
          body: args,
          form: true,
        }),
      ),
  );
}
