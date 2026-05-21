# @rickythegreat1/cloudways-mcp

Model Context Protocol server for [Cloudways](https://www.cloudways.com/). Lets AI assistants (Claude Code, Claude Desktop, Cursor, etc.) manage your servers, apps, deployments, SSL, cron, services, logs, monitoring, and backups — and run arbitrary commands over SSH.

Unlike the read-only `cw-mcp`, this one supports **write operations**: launch servers, deploy code, install SSL, restart services, edit files over SSH.

## Features

**70+ tools across 18 modules** covering everything you can do in the Cloudways console:

| Module | Tools |
|---|---|
| Reference | `list_providers`, `list_regions`, `list_instance_sizes`, `list_apps_catalog`, `list_packages` |
| Servers | `list_servers`, `get_server`, `launch_server`, `restart_server`, `scale_server`, `terminate_server`, `clone_server`, `list_snapshots`, `create_snapshot`, `restore_snapshot` |
| Apps | `list_apps`, `get_app`, `create_app`, `clone_app`, `delete_app`, `restart_app`, `set_php_version`, `update_webroot`, `set_php_fpm_settings`, `toggle_app_cache`, `purge_varnish` |
| Git | `link_git_repo`, `pull_git`, `deploy_history`, `rollback_deploy` |
| SSL | `install_letsencrypt`, `check_ssl_expiry`, `force_https`, `install_custom_ssl`, `delete_ssl`, `renew_letsencrypt` |
| Domains | `add_domain`, `list_domains`, `remove_domain` |
| Services | `restart_service`, `service_status` |
| Cron | `list_cron`, `set_cron` |
| **SSH** | `ssh_exec`, `ssh_read_file`, `ssh_write_file` |
| Logs | `tail_log`, `grep_log` |
| Monitoring | `server_metrics`, `app_metrics` |
| Backups | `backup_now`, `list_backups`, `restore_backup`, `set_backup_frequency` |
| Database | `get_db_credentials`, `change_db_password`, `db_backup_now`, `list_databases` |
| Security | `list_whitelisted_ips`, `whitelist_ip`, `unwhitelist_ip`, `list_ssh_keys`, `add_ssh_key`, `delete_ssh_key` |
| Projects | `list_projects`, `create_project`, `attach_app_to_project` |
| Team | `list_team_members`, `invite_team_member` |
| Billing | `get_account`, `list_invoices`, `list_addons`, `toggle_addon` |
| Staging | `create_staging`, `push_to_live`, `pull_from_live` |
| WordPress | `wp_cli`, `wp_search_replace` |

The SSH primitives are the universal force multiplier — they let Claude run `composer`, `npm`, `artisan`, `bin/magento`, edit `.htaccess`/`wp-config.php`/`.env`, etc., without dedicated wrappers. The dedicated `wp_cli` tool wraps SSH with the right working directory for WordPress.

## Install

```sh
npm install -g @rickythegreat1/cloudways-mcp
```

## Configure

Get your API key from https://platform.cloudways.com/api, then:

```sh
export CLOUDWAYS_EMAIL=you@example.com
export CLOUDWAYS_API_KEY=your-api-key
```

### Claude Code

Add to your MCP config (`~/.claude.json` or via `claude mcp add`):

```json
{
  "mcpServers": {
    "cloudways": {
      "command": "cloudways-mcp",
      "env": {
        "CLOUDWAYS_EMAIL": "you@example.com",
        "CLOUDWAYS_API_KEY": "your-api-key"
      }
    }
  }
}
```

### Claude Desktop / Cursor

Same config shape — point to the `cloudways-mcp` binary.

## Hosted / Shared deployment (HTTP transport)

```sh
CLOUDWAYS_MCP_BEARER=$(openssl rand -hex 32) \
PORT=3000 \
cloudways-mcp --transport http
```

Clients connect with `Authorization: Bearer <token>`. Each request can override credentials via `X-Cloudways-Email` / `X-Cloudways-Api-Key` headers, enabling multi-tenant deployments.

## Develop

```sh
git clone https://github.com/Rickythegreat1/cloudways-mcp.git
cd cloudways-mcp
npm install
cp .env.example .env  # fill in your creds
npm run dev
```

## License

MIT
