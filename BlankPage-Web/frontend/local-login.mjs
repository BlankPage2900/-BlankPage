import { DatabaseSync } from 'node:sqlite'
import { preview } from 'vite'
import { pilotSession } from '../deploy/src/pilot-auth.mjs'
import { publicApi } from '../deploy/src/public-api.mjs'

export async function start(sql) {
  const sqlite = new DatabaseSync(':memory:')
  sqlite.exec(sql)
  const db = {
    prepare(query) {
      const stmt = sqlite.prepare(query)
      let args = []
      return {
        bind(...values) { args = values; return this },
        first: () => stmt.get(...args),
        run: () => stmt.run(...args)
      }
    },
    batch(statements) {
      sqlite.exec('BEGIN')
      try {
        for (const statement of statements) statement.run()
        sqlite.exec('COMMIT')
      } catch (error) {
        sqlite.exec('ROLLBACK')
        throw error
      }
    }
  }
  async function api(req, res, next) {
    if (!req.url.startsWith('/api/')) return next()
    try {
      const url = new URL('http://localhost:8787' + req.url)
      const request = new Request(url, {
        headers: req.headers, method: req.method, duplex: 'half',
        body: ['GET','HEAD'].includes(req.method) ? undefined : req
      })
      const response = url.pathname === '/api/session'
        ? await pilotSession(request, db)
        : url.pathname === '/api/chat' ? new Response(null, {status:403})
        : await publicApi(url, req.method)
      res.writeHead(response.status, Object.fromEntries(response.headers))
      res.end(Buffer.from(await response.arrayBuffer()))
    } catch (error) { next(error) }
  }
  await preview({
    configFile: false,
    build: { outDir: '.wrangler/chat-assets' },
    preview: { host: '127.0.0.1', port: 8787, strictPort: true, cors: false },
    plugins: [{ name: 'local-login', configurePreviewServer(server) {
      server.middlewares.use(api)
    }}]
  })
}
