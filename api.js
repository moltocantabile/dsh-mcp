/**
 * Host API behind the MCP settings page.
 *
 * The page edits the complete server list and saves it through ConfigEditor,
 * so the change lands in the profile's cordis.patch.yml and goes through the
 * normal Loader reconciliation. Saving a new configuration remounts the
 * plugin through the standard path; nothing here owns a connection itself.
 */
export const API_PREFIX = '/dsh-mcp/api'

const MAX_BODY = 2 * 1024 * 1024

async function readBody(req) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    const part = Buffer.from(chunk)
    size += part.length
    if (size > MAX_BODY) throw new Error('请求体过大')
    chunks.push(part)
  }
  return Buffer.concat(chunks).toString('utf8')
}

function sendJson(res, code, value) {
  res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
  res.end(JSON.stringify(value))
}

/**
 * Register the settings API on the web server and return its disposer.
 * @param {object} scope child context carrying webServer and configEditor
 * @param {{entryId: string, getServers: () => unknown[], validateServers: (servers: unknown[]) => string | null}} options
 * @returns {() => void}
 */
export function registerConfigApi(scope, options) {
  const { webServer, configEditor } = scope
  return webServer.register({
    kind: 'prefix',
    path: API_PREFIX,
    handler: (req, res) => {
      void (async () => {
        try {
          const pathname = new URL(req.url ?? '/', 'http://dsh.invalid').pathname
          const path = pathname.slice(API_PREFIX.length) || '/'

          if (req.method === 'GET' && (path === '/' || path === '/config')) {
            sendJson(res, 200, {
              ok: true,
              servers: options.getServers(),
              configPath: configEditor.documentPath,
            })
            return
          }

          if (req.method === 'POST' && path === '/config') {
            let payload
            try {
              payload = JSON.parse((await readBody(req)) || '{}')
            } catch (error) {
              sendJson(res, 400, { ok: false, error: `请求 JSON 无效：${String(error)}` })
              return
            }
            if (payload === null || typeof payload !== 'object' || !Array.isArray(payload.servers)) {
              sendJson(res, 400, { ok: false, error: '请求必须带有 servers 数组' })
              return
            }
            const invalid = options.validateServers(payload.servers)
            if (invalid !== null) {
              sendJson(res, 400, { ok: false, error: invalid })
              return
            }
            const entry = configEditor.entries().find((item) => item.options.id === options.entryId)
            if (entry === undefined) {
              sendJson(res, 409, { ok: false, error: '找不到当前插件的配置条目；配置可能正在重载，请刷新页面后重试' })
              return
            }
            await configEditor.edit(entry, (current) => ({ ...current, servers: payload.servers }))
            sendJson(res, 200, { ok: true, servers: payload.servers, configPath: configEditor.documentPath })
            return
          }

          sendJson(res, 404, { ok: false, error: '未知的配置接口' })
        } catch (error) {
          sendJson(res, 400, { ok: false, error: error instanceof Error ? error.message : String(error) })
        }
      })()
    },
  })
}
