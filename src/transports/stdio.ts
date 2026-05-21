import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CloudwaysClient } from "../api/client.js";
import { createServer } from "../server.js";

export async function runStdio(): Promise<void> {
  const email = process.env.CLOUDWAYS_EMAIL;
  const apiKey = process.env.CLOUDWAYS_API_KEY;
  if (!email || !apiKey) {
    process.stderr.write(
      "ERROR: CLOUDWAYS_EMAIL and CLOUDWAYS_API_KEY must be set in the environment.\n",
    );
    process.exit(1);
  }

  const client = new CloudwaysClient({
    email,
    apiKey,
    apiBase: process.env.CLOUDWAYS_API_BASE,
  });

  const server = createServer(client);
  const transport = new StdioServerTransport();
  await server.connect(transport);
}
