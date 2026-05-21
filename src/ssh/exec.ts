import { NodeSSH } from "node-ssh";
import type { SshCreds } from "./credentials.js";

export interface ExecResult {
  stdout: string;
  stderr: string;
  code: number | null;
}

export interface ExecOptions {
  cwd?: string;
  timeoutMs?: number;
}

export async function sshExec(
  creds: SshCreds,
  command: string,
  opts: ExecOptions = {},
): Promise<ExecResult> {
  const ssh = new NodeSSH();
  try {
    await ssh.connect({
      host: creds.host,
      username: creds.username,
      password: creds.password,
      port: creds.port,
      readyTimeout: opts.timeoutMs ?? 30_000,
    });
    const result = await ssh.execCommand(command, {
      cwd: opts.cwd,
      execOptions: { pty: false },
    });
    return {
      stdout: result.stdout,
      stderr: result.stderr,
      code: result.code,
    };
  } finally {
    ssh.dispose();
  }
}
