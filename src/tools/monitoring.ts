import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CloudwaysClient } from "../api/client.js";
import { jsonResult } from "./helpers.js";

const Duration = z
  .enum(["1h", "12h", "1d", "7d", "1m", "3m"])
  .describe("Time window: 1h, 12h, 1d, 7d, 1m (month), 3m");

const ServerResource = z.enum([
  "idle_cpu",
  "used_ram",
  "free_disk",
  "bandwidth",
  "disk_io",
]);

const AppResource = z.enum([
  "bandwidth",
  "disk_usage",
  "php_cpu",
  "php_memory",
  "mysql_cpu",
  "mysql_memory",
]);

export function registerMonitoringTools(server: McpServer, client: CloudwaysClient): void {
  server.tool(
    "server_metrics",
    "Fetch server-level monitoring metrics (CPU, RAM, disk, bandwidth, IO) over a time window.",
    {
      server_id: z.string(),
      resource: ServerResource,
      duration: Duration,
    },
    async (args) =>
      jsonResult(async () =>
        client.request("/server/monitor_summary", { query: args }),
      ),
  );

  server.tool(
    "app_metrics",
    "Fetch app-level monitoring metrics (bandwidth, disk, PHP/MySQL CPU & memory) over a time window.",
    {
      server_id: z.string(),
      app_id: z.string(),
      resource: AppResource,
      duration: Duration,
    },
    async (args) =>
      jsonResult(async () =>
        client.request("/app/monitor_summary", { query: args }),
      ),
  );
}
