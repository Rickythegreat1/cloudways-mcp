import type { CloudwaysClient } from "../api/client.js";

export interface SshCreds {
  host: string;
  username: string;
  password: string;
  port: number;
}

interface ServerResponse {
  server: {
    public_ip: string;
    master_user: string;
    master_password: string;
    apps?: Array<{
      id: string | number;
      sys_user: string;
      sys_password: string;
    }>;
  };
}

export async function resolveSshCreds(
  client: CloudwaysClient,
  serverId: string | number,
  appId?: string | number,
): Promise<SshCreds> {
  const data = await client.request<ServerResponse>("/server", {
    query: { server_id: serverId },
  });

  const { public_ip, master_user, master_password, apps } = data.server;

  if (appId !== undefined) {
    const app = apps?.find((a) => String(a.id) === String(appId));
    if (!app) {
      throw new Error(`App ${appId} not found on server ${serverId}`);
    }
    return {
      host: public_ip,
      username: app.sys_user,
      password: app.sys_password,
      port: 22,
    };
  }

  return {
    host: public_ip,
    username: master_user,
    password: master_password,
    port: 22,
  };
}
