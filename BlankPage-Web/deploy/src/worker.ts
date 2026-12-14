import { publicApi } from './public-api.mjs'

interface Environment {
  API_ORIGIN?: string
}

const routes = [
  { path: /^\/api\/(materials|bandgap|learning\/(curriculum|progress)|magazine|tasks(?:\/task_[A-Za-z0-9_-]+)?)$/, allow: 'GET, HEAD' },
  { path: /^\/api\/accounts$|^\/api\/learning\/chapter$/, allow: 'POST' },
  { path: /^\/api\/session$/, allow: 'GET, HEAD, POST, DELETE' },
  { path: /^\/api\/projects$|^\/api\/projects\/[A-Za-z0-9._-]+\/datasets$/, allow: 'GET, HEAD, POST' },
  { path: /^\/api\/projects\/[A-Za-z0-9._-]+\/(open|datasets\/import-materials|graphs)$/, allow: 'POST' },
  { path: /^\/api\/projects\/[A-Za-z0-9._-]+(?:\/datasets\/[A-Za-z0-9._-]+|\/graphs\/graph_[a-f0-9]{24})?$/, allow: 'GET, HEAD' },
]

export default {
  async fetch(request: Request, env: Environment): Promise<Response> {
    const incoming = new URL(request.url)
    const route = routes.find(({ path }) => path.test(incoming.pathname))
    if (!route) {
      return Response.json({ error: 'Endpoint not found.' }, { status: 404 })
    }
    if (!route.allow.split(', ').includes(request.method)) {
      return Response.json({ error: 'Method not allowed.' }, {
        status: 405,
        headers: { Allow: route.allow },
      })
    }
    // Keep registration closed even when the upstream still runs an older build.
    if (incoming.pathname === '/api/accounts') {
      return Response.json({
        code: 'registration_closed',
        error: 'Registration is unavailable.',
        error_zh: '注册暂未开放。',
      }, { status: 403, headers: { 'Cache-Control': 'no-store' } })
    }
    if (!env.API_ORIGIN) {
      return publicApi(incoming, request.method)
    }
    const origin = URL.parse(env.API_ORIGIN)
    if (origin?.protocol !== 'https:' || origin.origin === incoming.origin ||
        origin.hostname.endsWith('.hf.space')) {
      return Response.json({ error: 'The API service is unavailable.' }, { status: 503 })
    }

    const target = new URL(incoming.pathname + incoming.search, origin.origin)
    const headers = new Headers()
    for (const name of ['content-type', 'cookie', 'origin']) {
      const value = request.headers.get(name)
      if (value !== null) headers.set(name, value)
    }
    try {
      return await fetch(target, { method: request.method, headers, body: request.body, redirect: 'manual' })
    } catch {
      return Response.json({ error: 'The API service is unavailable.' }, { status: 502 })
    }
  },
}
