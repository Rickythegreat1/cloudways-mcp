import express, { type Request, type Response } from "express";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { randomUUID } from "node:crypto";
import { CloudwaysClient } from "../api/client.js";
import { createServer } from "../server.js";

export interface HttpOptions {
  port: number;
  bearer?: string;
}

export async function runHttp(opts: HttpOptions): Promise<void> {
  const app = express();
  app.use(express.json({ limit: "4mb" }));

  app.get("/healthz", (_req, res) => {
    res.json({ ok: true, name: "cloudways-mcp" });
  });

  app.post("/mcp", async (req: Request, res: Response) => {
    if (opts.bearer) {
      const header = req.header("authorization") ?? "";
      const provided = header.startsWith("Bearer ") ? header.slice(7) : "";
      if (provided !== opts.bearer) {
        res.status(401).json({ error: "Unauthorized" });
        return;
      }
    }

    const email = req.header("x-cloudways-email") ?? process.env.CLOUDWAYS_EMAIL;
    const apiKey = req.header("x-cloudways-api-key") ?? process.env.CLOUDWAYS_API_KEY;
    if (!email || !apiKey) {
      res.status(400).json({
        error: "Missing Cloudways credentials",
        hint: "Send X-Cloudways-Email and X-Cloudways-Api-Key headers, or set env vars.",
      });
      return;
    }

    const client = new CloudwaysClient({
      email,
      apiKey,
      apiBase: process.env.CLOUDWAYS_API_BASE,
    });
    const server = createServer(client);
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: () => randomUUID(),
    });
    res.on("close", () => {
      transport.close();
      server.close();
    });
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  });

  app.listen(opts.port, () => {
    process.stderr.write(`cloudways-mcp listening on http://0.0.0.0:${opts.port}/mcp\n`);
  });
}
