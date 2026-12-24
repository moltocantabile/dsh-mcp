window.__ModuleLoader__.load({
  id: '@local/dsh-mcp',
  factory: (require) => {
    const module = { exports: {} }
    const exports = module.exports
    const React = require('react')
    const { useCallback, useEffect, useState } = React
    const h = React.createElement

    const API = '/dsh-mcp/api'
    const SELECT_CLASS = 'dshm_select'
    const CSS_TAG_ID = '@local/dsh-mcp/settings.css'

    const CSS = `
.dshm_section{display:flex;flex-direction:column;gap:14px;max-width:860px;color:var(--dsw-alias-label-primary);font-family:var(--dsw-font-family);font-size:13px;line-height:20px}
.dshm_heading{margin:0;font-size:18px;font-weight:600;line-height:26px}
.dshm_intro{margin:0;color:var(--dsw-alias-label-tertiary);font-size:13px;line-height:20px}
.dshm_statusRow{display:flex;align-items:center;gap:8px;margin:0;color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:18px}
.dshm_card{display:flex;flex-direction:column;gap:10px;min-width:0;padding:14px;border:.5px solid var(--dsw-alias-settings-card-stroke);border-radius:var(--dsw-radius-xl);background:var(--dsw-alias-settings-card-fill)}
.dshm_cardHead{display:flex;align-items:center;gap:8px;min-width:0}
.dshm_cardTitle{font-size:14px;font-weight:600;line-height:20px;margin:0;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dshm_grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 14px}
.dshm_field{display:flex;flex-direction:column;gap:5px;min-width:0}
.dshm_fieldFull{grid-column:1 / -1}
.dshm_label{font-size:12px;font-weight:500;color:var(--dsw-alias-label-secondary);line-height:18px}
.dshm_hint{font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary);overflow-wrap:anywhere}
.dshm_input,.dshm_select,.dshm_textarea{width:100%;box-sizing:border-box;border:.5px solid var(--dsw-alias-settings-card-stroke);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-module-platform);color:var(--dsw-alias-label-primary);font-family:inherit;font-size:13px;line-height:18px;padding:6px 9px;outline:none}
.dshm_select{appearance:auto;cursor:pointer}
.dshm_textarea{min-height:54px;resize:vertical;font-family:var(--ds-font-family-code,var(--dsw-font-family));line-height:17px}
.dshm_input:focus,.dshm_select:focus,.dshm_textarea:focus{border-color:var(--dsw-alias-interactive-stroke-brand)}
.dshm_check{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--dsw-alias-label-secondary);cursor:pointer;user-select:none}
.dshm_check input{accent-color:var(--dsw-alias-label-primary)}
.dshm_actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.dshm_btn{cursor:pointer;border:.5px solid var(--dsw-alias-settings-card-stroke);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;line-height:18px;padding:5px 10px}
.dshm_btn:hover:not(:disabled){background:var(--dsw-alias-bg-layer-3)}
.dshm_btn:disabled{opacity:.5;cursor:default}
.dshm_btnDanger{color:var(--dsw-alias-state-error-primary)}
.dshm_btnDanger:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover-danger)}
.dshm_empty{margin:0;padding:10px 0;color:var(--dsw-alias-label-tertiary);font-size:13px}
.dshm_note{margin:0;padding:8px 10px;border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-bg-module-platform);font-size:12px;line-height:18px;white-space:pre-wrap;word-break:break-word}
.dshm_noteError{color:var(--dsw-alias-state-error-primary);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 8%,transparent)}
.dshm_noteOk{color:var(--dsw-alias-state-success-primary);background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 8%,transparent)}
.dshm_path{font-family:var(--ds-font-family-code,var(--dsw-font-family));font-size:11px;color:var(--dsw-alias-label-tertiary);overflow-wrap:anywhere}
`

    function ensureStyles() {
      if (typeof document === 'undefined') return
      const selector = `style[data-plugin-css=${JSON.stringify(CSS_TAG_ID)}]`
      const existing = document.querySelector(selector)
      if (existing !== null) {
        if (existing.textContent !== CSS) existing.textContent = CSS
        return
      }
      const tag = document.createElement('style')
      tag.dataset.plugin = '@local/dsh-mcp'
      tag.dataset.pluginCss = CSS_TAG_ID
      tag.textContent = CSS
      document.head.appendChild(tag)
    }

    function textOf(value) {
      return value === undefined || value === null ? '' : String(value)
    }

    function mapToLines(value) {
      if (value === null || typeof value !== 'object' || Array.isArray(value)) return ''
      return Object.entries(value).map(([key, item]) => `${key}=${textOf(item)}`).join('\n')
    }

    function headersToLines(value) {
      if (value === null || typeof value !== 'object' || Array.isArray(value)) return ''
      return Object.entries(value).map(([key, item]) => `${key}: ${textOf(item)}`).join('\n')
    }

    function linesToMap(text, separator) {
      const out = {}
      for (const rawLine of text.split(/\r?\n/)) {
        const line = rawLine.trim()
        if (line === '') continue
        const at = line.indexOf(separator)
        if (at <= 0) throw new Error(`“${line}” 缺少分隔符 ${separator}`)
        out[line.slice(0, at).trim()] = line.slice(at + separator.length).trim()
      }
      return out
    }

    function argsFromText(text) {
      return text.split(/\r?\n/).filter((line) => line.length > 0)
    }

    function numberFromText(value) {
      if (value === '' || value === null || value === undefined) return undefined
      const number = Number(value)
      if (!Number.isFinite(number)) throw new Error(`“${String(value)}” 不是有效数字`)
      return number
    }

    function toDraft(server) {
      const { args, env, headers, ...rest } = server ?? {}
      return {
        ...rest,
        serverName: textOf(rest.serverName),
        transport: textOf(rest.transport) || 'stdio',
        scope: rest.scope === 'agent' ? 'agent' : 'host',
        enabled: rest.enabled !== false,
        command: textOf(rest.command),
        argsText: Array.isArray(args) ? args.join('\n') : '',
        cwd: textOf(rest.cwd),
        envText: mapToLines(env),
        url: textOf(rest.url),
        headersText: headersToLines(headers),
        startupTimeoutMs: textOf(rest.startupTimeoutMs),
        toolCallTimeoutMs: textOf(rest.toolCallTimeoutMs),
        failOnStartupError: rest.failOnStartupError === true,
        toolLoading: rest.toolLoading === 'on-demand' ? 'on-demand' : 'eager',
      }
    }

    function fromDraft(draft) {
      const {
        argsText, envText, headersText, startupTimeoutMs, toolCallTimeoutMs,
        failOnStartupError, toolLoading, enabled, ...server
      } = draft
      if (textOf(server.serverName).trim() === '') throw new Error('serverName 不能为空')
      server.serverName = server.serverName.trim()
      if (!enabled) server.enabled = false
      else delete server.enabled

      if (server.transport === 'stdio') {
        server.command = textOf(server.command).trim()
        server.args = argsFromText(argsText)
        if (textOf(server.cwd).trim() === '') delete server.cwd
        else server.cwd = server.cwd.trim()
        const env = linesToMap(envText, '=')
        if (Object.keys(env).length > 0) server.env = env
        else delete server.env
        delete server.url
        delete server.headers
      } else {
        server.url = textOf(server.url).trim()
        const headers = linesToMap(headersText, ':')
        if (Object.keys(headers).length > 0) server.headers = headers
        else delete server.headers
        delete server.command
        delete server.args
        delete server.cwd
        delete server.env
      }

      const startup = numberFromText(startupTimeoutMs)
      if (startup === undefined) delete server.startupTimeoutMs
      else server.startupTimeoutMs = startup
      const callTimeout = numberFromText(toolCallTimeoutMs)
      if (callTimeout === undefined) delete server.toolCallTimeoutMs
      else server.toolCallTimeoutMs = callTimeout
      server.failOnStartupError = failOnStartupError === true
      if (toolLoading === 'on-demand') server.toolLoading = 'on-demand'
      else delete server.toolLoading
      return server
    }

    async function request(path, init) {
      const response = await fetch(API + path, {
        headers: { 'content-type': 'application/json' },
        ...init,
      })
      let body
      try { body = await response.json() } catch { body = {} }
      if (!response.ok || body.ok !== true) throw new Error(body.error || `HTTP ${response.status}`)
      return body
    }

    function Check({ checked, onChange, label }) {
      return h('label', { className: 'dshm_check' },
        h('input', { type: 'checkbox', checked, onChange: (event) => onChange(event.target.checked) }),
        label)
    }

    function ServerCard({ server, index, busy, onChange, onRemove }) {
      const patch = (partial) => onChange(index, partial)
      const stdio = server.transport === 'stdio'
      return h('section', { className: 'dshm_card' },
        h('div', { className: 'dshm_cardHead' },
          h('h3', { className: 'dshm_cardTitle' }, `服务器 #${index + 1}：${server.serverName || '未命名'}`),
          h(Check, { checked: server.enabled, onChange: (checked) => patch({ enabled: checked }), label: '启用' }),
          h('button', {
            type: 'button', className: 'dshm_btn dshm_btnDanger', disabled: busy,
            onClick: () => onRemove(index), 'aria-label': `删除服务器 ${index + 1}`,
          }, '删除')),
        h('div', { className: 'dshm_grid' },
          h('label', { className: 'dshm_field' },
            h('span', { className: 'dshm_label' }, '名称（serverName）'),
            h('input', {
              className: 'dshm_input', value: server.serverName, placeholder: 'my-mcp-server',
              onChange: (event) => patch({ serverName: event.target.value }),
            }),
            h('span', { className: 'dshm_hint' }, '用于工具名 mcp__<serverName>__*；本次配置中必须唯一。')),
          h('label', { className: 'dshm_field' },
            h('span', { className: 'dshm_label' }, '作用域（scope）'),
            h('select', { className: SELECT_CLASS, value: server.scope, onChange: (event) => patch({ scope: event.target.value }) },
              h('option', { value: 'host' }, 'Host（全局）'),
              h('option', { value: 'agent' }, 'Agent（每个会话独立）')),
            h('span', { className: 'dshm_hint' }, server.scope === 'agent'
              ? 'stdio 未设置 cwd 时，使用当前 Agent 的工作目录。'
              : '整个 Harness 共享一个 MCP 连接。')),
          h('label', { className: 'dshm_field' },
            h('span', { className: 'dshm_label' }, '传输方式（transport）'),
            h('select', { className: SELECT_CLASS, value: server.transport, onChange: (event) => patch({ transport: event.target.value }) },
              h('option', { value: 'stdio' }, 'stdio（本地进程）'),
              h('option', { value: 'streamable-http' }, 'streamable-http（HTTP 服务）'))),
          server.transport === 'stdio'
            ? h('label', { className: 'dshm_field' },
                h('span', { className: 'dshm_label' }, '启动命令（command）'),
                h('input', {
                  className: 'dshm_input', value: server.command, placeholder: 'npx',
                  onChange: (event) => patch({ command: event.target.value }),
                }))
            : h('label', { className: 'dshm_field' },
                h('span', { className: 'dshm_label' }, '服务地址（url）'),
                h('input', {
                  className: 'dshm_input', value: server.url, placeholder: 'http://localhost:3000/mcp',
                  onChange: (event) => patch({ url: event.target.value }),
                })),
          server.transport === 'stdio'
            ? h('label', { className: 'dshm_field dshm_fieldFull' },
                h('span', { className: 'dshm_label' }, '参数（args）——每行一个'),
                h('textarea', {
                  className: 'dshm_textarea', value: server.argsText, rows: 3, placeholder: '-y\n@modelcontextprotocol/server-github',
                  onChange: (event) => patch({ argsText: event.target.value }),
                }))
            : h('label', { className: 'dshm_field dshm_fieldFull' },
                h('span', { className: 'dshm_label' }, '请求头（headers）——每行一个 Name: value'),
                h('textarea', {
                  className: 'dshm_textarea', value: server.headersText, rows: 3, placeholder: 'Authorization: Bearer …',
                  onChange: (event) => patch({ headersText: event.target.value }),
                })),
          server.transport === 'stdio'
            ? h('label', { className: 'dshm_field' },
                h('span', { className: 'dshm_label' }, '工作目录（cwd，可选）'),
                h('input', {
                  className: 'dshm_input', value: server.cwd, placeholder: server.scope === 'agent' ? '留空 = Agent 工作目录' : '',
                  onChange: (event) => patch({ cwd: event.target.value }),
                }))
            : null,
          server.transport === 'stdio'
            ? h('label', { className: 'dshm_field' },
                h('span', { className: 'dshm_label' }, '环境变量（env，可选）——每行 KEY=VALUE'),
                h('textarea', {
                  className: 'dshm_textarea', value: server.envText, rows: 2, placeholder: 'GITHUB_TOKEN=…',
                  onChange: (event) => patch({ envText: event.target.value }),
                }))
            : null,
          h('label', { className: 'dshm_field' },
            h('span', { className: 'dshm_label' }, '启动/初始同步超时（ms，可选）'),
            h('input', {
              className: 'dshm_input', type: 'number', min: 1, value: server.startupTimeoutMs, placeholder: '默认不设总时限',
              onChange: (event) => patch({ startupTimeoutMs: event.target.value }),
            })),
          h('label', { className: 'dshm_field' },
            h('span', { className: 'dshm_label' }, '单次工具调用超时（ms，可选）'),
            h('input', {
              className: 'dshm_input', type: 'number', min: 1, value: server.toolCallTimeoutMs, placeholder: '默认 60000',
              onChange: (event) => patch({ toolCallTimeoutMs: event.target.value }),
            })),
          h('div', { className: 'dshm_field' },
            h('span', { className: 'dshm_label' }, '行为'),
            h(Check, {
              checked: server.failOnStartupError,
              onChange: (checked) => patch({ failOnStartupError: checked }),
              label: '启动失败时阻止插件加载',
            }),
            h('label', { className: 'dshm_check' },
              '工具加载：',
              h('select', {
                className: SELECT_CLASS, value: server.toolLoading,
                onChange: (event) => patch({ toolLoading: event.target.value }),
              },
                h('option', { value: 'eager' }, 'eager（直接注入）'),
                h('option', { value: 'on-demand' }, 'on-demand（按需加载）')))),
        )
      )
    }

    function SettingsPanel() {
      const [servers, setServers] = useState([])
      const [loaded, setLoaded] = useState(false)
      const [busy, setBusy] = useState(false)
      const [path, setPath] = useState('')
      const [note, setNote] = useState(null)

      const say = useCallback((text, isErr = false) => setNote(text ? { text, isErr } : null), [])

      const adopt = useCallback((body) => {
        setServers(Array.isArray(body.servers) ? body.servers.map(toDraft) : [])
        setLoaded(true)
        if (body.configPath) setPath(body.configPath)
      }, [])

      const load = useCallback(() => {
        say('')
        request('/config').then(adopt).catch((error) => say(`加载失败：${String(error.message || error)}`, true))
      }, [adopt, say])

      useEffect(() => { ensureStyles(); load() }, [load])

      const patch = useCallback((index, partial) => {
        setServers((current) => current.map((server, at) => (at === index ? { ...server, ...partial } : server)))
        setNote(null)
      }, [])
      const remove = useCallback((index) => {
        setServers((current) => current.filter((_, at) => at !== index))
      }, [])
      const add = useCallback(() => {
        setServers((current) => [...current, {
          serverName: '',
          transport: 'stdio',
          scope: 'host',
          enabled: true,
          command: '',
          argsText: '',
          cwd: '',
          envText: '',
          url: '',
          headersText: '',
          startupTimeoutMs: '30000',
          toolCallTimeoutMs: '',
          failOnStartupError: false,
          toolLoading: 'eager',
        }])
      }, [])

      const save = useCallback(() => {
        let payload
        try { payload = servers.map(fromDraft) } catch (error) {
          say(`配置有误：${String(error.message || error)}`, true)
          return
        }
        setBusy(true)
        say('')
        request('/config', { method: 'POST', body: JSON.stringify({ servers: payload }) })
          .then((body) => {
            adopt(body)
            say('已保存并应用。配置已写入 profile，插件正在按新服务器列表重载。', false)
          })
          .catch((error) => say(`保存失败：${String(error.message || error)}`, true))
          .finally(() => setBusy(false))
      }, [servers, adopt, say])

      if (!loaded) {
        return h('div', { className: 'dshm_section' },
          h('h2', { className: 'dshm_heading' }, 'MCP 服务器'),
          h('p', { className: 'dshm_statusRow' }, note ? note.text : '正在加载配置…'))
      }

      return h('div', { className: 'dshm_section' },
        h('h2', { className: 'dshm_heading' }, 'MCP 服务器'),
        h('p', { className: 'dshm_intro' }, '管理 @local/dsh-mcp 加载的 MCP 服务器。每台服务器可以单独选择 Host 或 Agent 作用域；保存后写入 profile 配置，并由 DSH 的 Loader 按新配置重新加载插件。'),
        h('p', { className: 'dshm_statusRow' },
          h('span', null, busy ? '正在保存并重载…' : '已加载，可直接编辑。'),
          h('button', { type: 'button', className: 'dshm_btn', onClick: load, disabled: busy }, '重新载入')),
        servers.length === 0
          ? h('p', { className: 'dshm_empty' }, '还没有配置 MCP 服务器。点击“添加服务器”开始。')
          : servers.map((server, index) => h(ServerCard, {
              key: index,
              server, index, busy,
              onChange: patch, onRemove: remove,
            })),
        h('div', { className: 'dshm_actions' },
          h('button', { type: 'button', className: 'dshm_btn', onClick: add, disabled: busy }, '＋ 添加服务器'),
          h('button', { type: 'button', className: 'dshm_btn', onClick: save, disabled: busy }, busy ? '保存中…' : '保存并应用'),
          h('button', { type: 'button', className: 'dshm_btn', onClick: load, disabled: busy }, '还原修改')),
        h('p', { className: 'dshm_hint' }, `配置文件：`),
        h('code', { className: 'dshm_path' }, path || '（未知）'),
        note ? h('pre', {
          className: 'dshm_note ' + (note.isErr ? 'dshm_noteError' : 'dshm_noteOk'),
          role: note.isErr ? 'alert' : 'status',
        }, note.text) : null,
      )
    }

    exports.inject = ['slots']
    exports.apply = function apply(ctx) {
      ensureStyles()
      ctx.effect(
        () => ctx.slots.inject('settings.section', () => ctx.slots.register({
          name: 'settings.section',
          id: 'dsh-mcp-settings',
          order: 56,
          label: () => 'MCP 服务器',
        }, SettingsPanel)),
        '@local/dsh-mcp: settings page',
      )
    }
    return module.exports
  },
})
