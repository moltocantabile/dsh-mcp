import z from '@deepseek-ai/schemastery'
import * as McpClient from '@deepseek-ai/dsh-mcp-client'
import { registerConfigApi } from './api.js'

export const name = 'dsh-mcp'
export const inject = ['agents', 'workingDirectory']

export const Config = z.object({
  servers: z.array(z.dict(z.any())).default([]),
})

function entriesOf(config) {
  return config.servers.map((server, index) => {
    const scope = server.scope ?? 'host'
    if (scope !== 'host' && scope !== 'agent') {
      throw new Error(`servers[${index}].scope must be "host" or "agent"`)
    }
    return { server, index, scope }
  })
}

export function resolveServerConfig(server, sessionCwd, index) {
  const { scope, ...input } = server
  if (scope === 'agent' && input.transport === 'stdio' && (input.cwd === undefined || input.cwd === '')) {
    input.cwd = sessionCwd
  }
  return McpClient.Config(input, { path: ['servers', String(index)] })
}

/** Explain whether a complete server list is safe to hand to the Loader. */
export function validateServers(servers) {
  if (!Array.isArray(servers)) return 'servers 必须是数组'
  const names = new Set()
  for (const [index, server] of servers.entries()) {
    if (server === null || typeof server !== 'object' || Array.isArray(server)) return `servers[${index}] 必须是对象`
    if (typeof server.serverName !== 'string' || server.serverName.trim() === '') return `servers[${index}].serverName 不能为空`
    if (names.has(server.serverName)) return `serverName 重复：${server.serverName}`
    names.add(server.serverName)
    if (server.scope !== undefined && server.scope !== 'host' && server.scope !== 'agent') {
      return `servers[${index}].scope 只能是 host 或 agent`
    }
    if (server.enabled !== undefined && typeof server.enabled !== 'boolean') return `servers[${index}].enabled 必须是布尔值`
    try {
      resolveServerConfig(server, undefined, index)
    } catch (error) {
      return `servers[${index}]（${server.serverName}）无效：${error instanceof Error ? error.message : String(error)}`
    }
  }
  return null
}

async function mount(ctx, ownerCtx, server, index, sessionCwd) {
  if (server.enabled === false) return
  try {
    const resolved = resolveServerConfig(server, sessionCwd, index)
    const fiber = ownerCtx.plugin(McpClient, resolved)
    await fiber
    return fiber
  } catch (error) {
    ctx.logger.warn(`dsh-mcp: server ${String(server.serverName ?? index)} failed: ${String(error)}`)
  }
}

export async function apply(ctx, config) {
  const entries = entriesOf(config)
  for (const { server, index, scope } of entries) {
    if (scope === 'host') await mount(ctx, ctx, server, index, undefined)
  }

  const scoped = entries.filter(entry => entry.scope === 'agent')
  const mounted = new Map()
  const mountedAgents = new WeakSet()

  async function mountAgent(agent, signal) {
    if (scoped.length === 0 || mountedAgents.has(agent)) return
    mountedAgents.add(agent)
    try {
      const sessionCwd = await ctx.workingDirectory.ensure(agent, signal ?? new AbortController().signal)
      const fibers = []
      for (const { server, index } of scoped) {
        const fiber = await mount(ctx, agent.ctx, server, index, sessionCwd)
        if (fiber) fibers.push(fiber)
      }
      mounted.set(agent, fibers)
    } catch (error) {
      ctx.logger.warn(`dsh-mcp: could not prepare Agent MCP servers: ${String(error)}`)
    }
  }

  ctx.effect(() => async () => {
    for (const fibers of mounted.values()) {
      await Promise.all(fibers.map(fiber => fiber.dispose()))
    }
    mounted.clear()
  }, 'dsh-mcp: dispose scoped clients')

  ctx.on('agent/disposed', ({ agent }) => {
    mounted.delete(agent)
    mountedAgents.delete(agent)
  })

  ctx.on('agent/created', ({ agent, signal }) => mountAgent(agent, signal))

  ctx.inject(['webServer', 'configEditor'], (scope) => {
    scope.effect(() => registerConfigApi(scope, {
      entryId: 'dsh-mcp',
      getServers: () => config.servers,
      validateServers,
    }), 'dsh-mcp: settings API')
  })

  for (const agent of ctx.agents.list()) await mountAgent(agent)
}
