import test from 'node:test'
import assert from 'node:assert/strict'
import { apply, resolveServerConfig, validateServers } from './index.js'

test('agent-scoped stdio defaults cwd to the agent workspace', () => {
  const config = resolveServerConfig({
    serverName: 'demo',
    transport: 'stdio',
    command: '/bin/echo',
    scope: 'agent',
  }, '/work/project', 0)
  assert.equal(config.cwd, '/work/project')
})

test('host-scoped stdio keeps the MCP client default cwd', () => {
  const config = resolveServerConfig({
    serverName: 'demo',
    transport: 'stdio',
    command: '/bin/echo',
    scope: 'host',
  }, '/work/project', 0)
  assert.equal(config.cwd, '')
})

test('preserves explicit cwd and rejects invalid scope', async () => {
  const config = resolveServerConfig({
    serverName: 'demo',
    transport: 'stdio',
    command: '/bin/echo',
    scope: 'agent',
    cwd: '/fixed',
  }, '/work/project', 0)
  assert.equal(config.cwd, '/fixed')
  await assert.rejects(() => apply({}, { servers: [{ scope: 'wrong' }] }), /scope/)
})

test('validates the complete server list before a settings save', () => {
  assert.equal(validateServers([
    { serverName: 'one', transport: 'stdio', command: '/bin/echo', scope: 'host' },
    { serverName: 'two', transport: 'streamable-http', url: 'http://localhost:3000/mcp', scope: 'agent' },
  ]), null)
  assert.match(validateServers([{ serverName: 'one', transport: 'stdio', command: '/bin/echo' }, { serverName: 'one', transport: 'stdio', command: '/bin/echo' }]), /重复/)
  assert.match(validateServers([{ serverName: 'one', transport: 'stdio', command: '/bin/echo', scope: 'bad' }]), /scope/)
  assert.match(validateServers([{ serverName: 'one', transport: 'stdio', scope: 'host' }]), /command/)
})

test('mounts host servers immediately and agent servers on creation', async () => {
  const handlers = new Map()
  const mounted = []
  const ctx = {
    workingDirectory: { ensure: async () => '/work/project' },
    logger: { warn: () => {} },
    plugin: async (_plugin, config) => { mounted.push(['host', config]) },
    on: (event, handler) => handlers.set(event, handler),
    effect: () => () => {},
    inject: () => {},
    agents: { list: () => [] },
  }
  await apply(ctx, {
    servers: [
      { serverName: 'host', transport: 'stdio', command: '/bin/echo', scope: 'host' },
      { serverName: 'agent', transport: 'stdio', command: '/bin/echo', scope: 'agent' },
      { serverName: 'off', transport: 'stdio', command: '/bin/echo', scope: 'agent', enabled: false },
    ],
  })
  assert.equal(mounted.length, 1)
  assert.equal(mounted[0][1].serverName, 'host')

  const agent = {
    ctx: { plugin: async (_plugin, config) => { mounted.push(['agent', config]) } },
  }
  await handlers.get('agent/created')({ agent, signal: new AbortController().signal })
  assert.equal(mounted.length, 2)
  assert.equal(mounted[1][0], 'agent')
  assert.equal(mounted[1][1].serverName, 'agent')
  assert.equal(mounted[1][1].cwd, '/work/project')
})

test('scans and mounts into already-live agents during plugin activation', async () => {
  const mounted = []
  const existingAgent = {
    ctx: { plugin: async (_plugin, config) => { mounted.push(config) } },
  }
  const ctx = {
    workingDirectory: { ensure: async () => '/work/existing' },
    logger: { warn: () => {} },
    plugin: async () => {},
    on: () => {},
    effect: () => () => {},
    inject: () => {},
    agents: { list: () => [existingAgent] },
  }
  await apply(ctx, {
    servers: [
      { serverName: 'live', transport: 'stdio', command: '/bin/echo', scope: 'agent' },
    ],
  })
  assert.equal(mounted.length, 1)
  assert.equal(mounted[0].serverName, 'live')
  assert.equal(mounted[0].cwd, '/work/existing')
})
