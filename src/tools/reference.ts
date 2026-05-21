import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CloudwaysClient } from "../api/client.js";
import { jsonResult } from "./helpers.js";

export function registerReferenceTools(server: McpServer, client: CloudwaysClient): void {
  server.tool(
    "list_providers",
    "List supported cloud providers (do, vultr, linode, aws, gce). Use the returned slugs when calling launch_server.",
    {},
    async () => jsonResult(async () => client.request("/providers")),
  );

  server.tool(
    "list_regions",
    "List available regions for a given cloud provider. Required before launch_server.",
    {
      cloud: z.enum(["do", "vultr", "linode", "aws", "gce"]),
    },
    async ({ cloud }) =>
      jsonResult(async () =>
        client.request("/providers/regions", { query: { cloud } }),
      ),
  );

  server.tool(
    "list_instance_sizes",
    "List available instance/plan sizes for a cloud provider. Required before launch_server or scale_server.",
    {
      cloud: z.enum(["do", "vultr", "linode", "aws", "gce"]),
    },
    async ({ cloud }) =>
      jsonResult(async () =>
        client.request("/providers/server_sizes", { query: { cloud } }),
      ),
  );

  server.tool(
    "list_apps_catalog",
    "List installable application stacks (wordpress, woocommerce, magento, laravel, drupal, php, joomla, etc.) with their available versions.",
    {},
    async () => jsonResult(async () => client.request("/apps")),
  );

  server.tool(
    "list_packages",
    "List PHP versions and other server-level package options available across providers.",
    {},
    async () => jsonResult(async () => client.request("/packages")),
  );
}
