#!/usr/bin/env node
import { runStdio } from "./transports/stdio.js";
import { runHttp } from "./transports/http.js";

function parseArgs(argv: string[]): { transport: "stdio" | "http" } {
  const args = argv.slice(2);
  const envTransport = process.env.CLOUDWAYS_MCP_TRANSPORT;
  let transport: "stdio" | "http" =
    envTransport === "http" ? "http" : "stdio";
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === "--transport" && args[i + 1]) {
      const value = args[i + 1];
      if (value === "http" || value === "stdio") {
        transport = value;
      }
      i++;
    } else if (arg === "--http") {
      transport = "http";
    }
  }
  return { transport };
}

async function main(): Promise<void> {
  const { transport } = parseArgs(process.argv);
  if (transport === "http") {
    const port = Number(process.env.PORT ?? 3000);
    await runHttp({
      port,
      bearer: process.env.CLOUDWAYS_MCP_BEARER || undefined,
    });
  } else {
    await runStdio();
  }
}

main().catch((err) => {
  process.stderr.write(`Fatal: ${err instanceof Error ? err.stack ?? err.message : String(err)}\n`);
  process.exit(1);
});
