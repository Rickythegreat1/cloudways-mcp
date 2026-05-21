import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CloudwaysClient } from "./api/client.js";
import { registerAllTools } from "./tools/index.js";

export const SERVER_NAME = "cloudways-mcp";
export const SERVER_VERSION = "0.1.0";

export function createServer(client: CloudwaysClient): McpServer {
  const server = new McpServer({
    name: SERVER_NAME,
    version: SERVER_VERSION,
  });
  registerAllTools(server, client);
  return server;
}
