import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CloudwaysClient } from "../api/client.js";
import { jsonResult } from "./helpers.js";

export function registerGitTools(server: McpServer, client: CloudwaysClient): void {
  server.tool(
    "link_git_repo",
    "Link a git repository to an app for deployments. SSH deploy key on the server must be added to the repo first.",
    {
      server_id: z.string(),
      app_id: z.string(),
      git_url: z.string().describe("SSH git URL (git@github.com:owner/repo.git)"),
      branch_name: z.string().describe("Branch to deploy from"),
      deploy_path: z.string().optional().describe("Subpath within the app webroot (empty = root)"),
    },
    async (args) =>
      jsonResult(async () =>
        client.request("/git/clone", { method: "POST", body: args, form: true }),
      ),
  );

  server.tool(
    "pull_git",
    "Pull latest changes from the linked git branch to deploy code.",
    {
      server_id: z.string(),
      app_id: z.string(),
      branch_name: z.string(),
      deploy_path: z.string().optional(),
    },
    async (args) =>
      jsonResult(async () =>
        client.request("/git/pull", { method: "POST", body: args, form: true }),
      ),
  );

  server.tool(
    "deploy_history",
    "List recent git deployment events for an app (commit, branch, timestamp, status).",
    {
      server_id: z.string(),
      app_id: z.string(),
    },
    async (args) =>
      jsonResult(async () => client.request("/git/history", { query: args })),
  );

  server.tool(
    "rollback_deploy",
    "Roll back to a previous git deployment by commit hash. Triggers a fresh pull at that ref.",
    {
      server_id: z.string(),
      app_id: z.string(),
      branch_name: z.string(),
      commit: z.string().describe("Commit SHA to roll back to"),
      deploy_path: z.string().optional(),
    },
    async (args) =>
      jsonResult(async () =>
        client.request("/git/pull", {
          method: "POST",
          body: { ...args, branch_name: `${args.branch_name}@${args.commit}` },
          form: true,
        }),
      ),
  );
}
