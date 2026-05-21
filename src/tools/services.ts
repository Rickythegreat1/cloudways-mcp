import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CloudwaysClient } from "../api/client.js";
import { jsonResult } from "./helpers.js";

const ServiceName = z.enum([
  "apache2",
  "nginx",
  "mysql",
  "php-fpm",
  "memcached",
  "varnish",
  "redis-server",
  "elasticsearch",
]);

export function registerServiceTools(server: McpServer, client: CloudwaysClient): void {
  server.tool(
    "restart_service",
    "Start, stop, or restart a server-level service. Affects all apps on the server.",
    {
      server_id: z.string(),
      service: ServiceName,
      action: z.enum(["start", "stop", "restart"]),
    },
    async ({ server_id, service, action }) =>
      jsonResult(async () =>
        client.request("/service/state", {
          method: "POST",
          body: { server_id, service, state: action },
          form: true,
        }),
      ),
  );

  server.tool(
    "service_status",
    "Get the current running state of a server-level service.",
    {
      server_id: z.string(),
      service: ServiceName,
    },
    async ({ server_id, service }) =>
      jsonResult(async () =>
        client.request("/service", { query: { server_id, service } }),
      ),
  );
}
