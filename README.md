# DSH MCP

`@local/dsh-mcp` loads MCP servers either once on the Host or inside each DSH Agent scope. The mode is a per-server configuration choice, so one plugin can serve both global and workspace-sensitive servers.

## Settings UI

Open **Settings → MCP 服务器**, or the bundle page in **Plugins → @local/dsh-mcp**. The page lists every configured server and edits its name, enabled switch, scope, transport, stdio command/arguments/cwd/environment, HTTP URL/headers, timeouts, startup failure behavior, and tool loading mode. **Save and apply** writes the complete server list through ConfigEditor and lets the Loader reload the plugin with the new configuration.

## Configuration

```yaml
- insert:
    - id: dsh-mcp
      name: '@local/dsh-mcp'
      config:
        servers:
          - serverName: codebase-memory-mcp
            transport: stdio
            command: /Users/colin/.local/bin/codebase-memory-mcp
            args: []
            scope: agent
            startupTimeoutMs: 30000
            failOnStartupError: true
```

Each entry accepts the normal `@deepseek-ai/dsh-mcp-client` fields plus:

| Field | Default | Meaning |
| --- | --- | --- |
| `scope` | `host` | `host` mounts once for the whole Harness; `agent` mounts in every Agent scope. |
| `enabled` | `true` | Skip an entry without deleting it. |

For `scope: agent`, a stdio entry with no `cwd` uses the Agent workspace. An explicit `cwd` stays fixed. Host-scoped entries keep the MCP client's normal cwd behavior. Agent-scoped clients, child processes, tools, and watchers are disposed with the Agent.

When the plugin activates, it also scans `ctx.agents.list()` and mounts agent-scoped servers into already-live Agents. Reloading the plugin therefore updates existing Sessions without requiring a new conversation; an in-flight model request sees the new tool definitions from its next step onward.
