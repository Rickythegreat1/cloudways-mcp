import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CloudwaysClient } from "../api/client.js";
import { jsonResult } from "./helpers.js";

export function registerTeamTools(server: McpServer, client: CloudwaysClient): void {
  server.tool(
    "list_team_members",
    "List team members in the Cloudways account, with roles and permissions.",
    {},
    async () => jsonResult(async () => client.request("/member")),
  );

  server.tool(
    "invite_team_member",
    "Invite a new team member to the account by email with specified permissions.",
    {
      name: z.string(),
      email: z.string().email(),
      permissions: z
        .object({
          is_admin: z.boolean().default(false),
          servers: z.array(z.string()).optional().describe("Server IDs they can manage"),
          billing: z.boolean().default(false),
          support: z.boolean().default(false),
          console: z.boolean().default(false),
        })
        .describe("Permission set for the new member"),
    },
    async (args) =>
      jsonResult(async () =>
        client.request("/member", {
          method: "POST",
          body: {
            name: args.name,
            email: args.email,
            permissions: JSON.stringify(args.permissions),
          },
          form: true,
        }),
      ),
  );
}
