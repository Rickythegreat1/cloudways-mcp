import { NodeSSH } from "node-ssh";
import type { SshCreds } from "./credentials.js";

const MAX_INLINE_BYTES = 1024 * 1024; // 1 MB safety cap

export async function sshReadFile(
  creds: SshCreds,
  remotePath: string,
): Promise<string> {
  const ssh = new NodeSSH();
  try {
    await ssh.connect({
      host: creds.host,
      username: creds.username,
      password: creds.password,
      port: creds.port,
      readyTimeout: 30_000,
    });

    const sizeResult = await ssh.execCommand(
      `stat -c %s ${shellEscape(remotePath)} 2>/dev/null || stat -f %z ${shellEscape(remotePath)}`,
    );
    const size = parseInt(sizeResult.stdout.trim(), 10);
    if (!Number.isFinite(size)) {
      throw new Error(`Could not stat ${remotePath}: ${sizeResult.stderr || "not found"}`);
    }
    if (size > MAX_INLINE_BYTES) {
      throw new Error(
        `File ${remotePath} is ${size} bytes — exceeds inline read limit of ${MAX_INLINE_BYTES}. Use ssh_exec with head/tail to read a slice.`,
      );
    }

    const result = await ssh.execCommand(`cat ${shellEscape(remotePath)}`);
    if (result.code !== 0) {
      throw new Error(`Read failed: ${result.stderr}`);
    }
    return result.stdout;
  } finally {
    ssh.dispose();
  }
}

export async function sshWriteFile(
  creds: SshCreds,
  remotePath: string,
  content: string,
): Promise<void> {
  const ssh = new NodeSSH();
  try {
    await ssh.connect({
      host: creds.host,
      username: creds.username,
      password: creds.password,
      port: creds.port,
      readyTimeout: 30_000,
    });
    const sftp = await ssh.requestSFTP();
    await new Promise<void>((resolve, reject) => {
      const stream = sftp.createWriteStream(remotePath);
      stream.on("error", reject);
      stream.on("close", resolve);
      stream.end(content);
    });
  } finally {
    ssh.dispose();
  }
}

function shellEscape(path: string): string {
  return `'${path.replace(/'/g, "'\\''")}'`;
}
