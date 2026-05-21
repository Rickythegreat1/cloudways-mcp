import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CloudwaysClient } from "../api/client.js";
import { jsonResult } from "./helpers.js";

export function registerProjectTools(server: McpServer, client: CloudwaysClient): void {
  server.tool(
    "list_projects",
    "List Cloudways projects in your account.",
    {},
    async () => jsonResult(async () => client.request("/project")),
  );

  server.tool(
    "create_project",
    "Create a new project and optionally attach apps to it.",
    {
      name: z.string(),
      app_ids: z
        .array(z.string())
        .optional()
        .describe("App IDs to attach at creation time"),
    },
    async ({ name, app_ids }) =>
      jsonResult(async () =>
        client.request("/project", {
          method: "POST",
          body: { name, app_ids: app_ids?.join(",") ?? "" },
          form: true,
        }),
      ),
  );

  server.tool(
    "attach_app_to_project",
    "Attach an app to an existing project.",
    {
      project_id: z.string(),
      app_id: z.string(),
    },
    async ({ project_id, app_id }) =>
      jsonResult(async () =>
        client.request(`/project/${project_id}`, {
          method: "PUT",
          body: { app_ids: app_id },
          form: true,
        }),
      ),
  );
}
