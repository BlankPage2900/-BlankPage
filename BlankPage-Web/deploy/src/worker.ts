import { publicApi } from './public-api.mjs'

interface Environment {
  BLANKPAGE_BACKEND?: { fetch(url: string, init: RequestInit): Promise<Response> }
  API_ORIGIN?: string
  GATEWAY_SECRET?: string
  ACCESS_CLIENT_ID?: string
  ACCESS_CLIENT_SECRET?: string
  PUBLIC_DEMO?: string
}

const routes = [
  { path: /^\/api\/projects\/[A-Za-z0-9._-]+\/datasets\/[A-Za-z0-9._-]+\/markdown$/, allow: 'GET, HEAD' },
  { path: /^\/api\/(materials|bandgap|learning\/(curriculum|progress)|magazine|tasks(?:\/task_[A-Za-z0-9_-]+)?)$/, allow: 'GET, HEAD' },
  { path: /^\/api\/(accounts|learning\/(chapter|understood)|chat)$/, allow: 'POST' },
  { path: /^\/api\/(chat\/permission|projects\/[A-Za-z0-9._-]+\/(plans|graphs))$/, allow: 'GET, HEAD, POST' },
  { path: /^\/api\/session$/, allow: 'GET, HEAD, POST, DELETE' },
  { path: /^\/api\/projects$|^\/api\/projects\/[A-Za-z0-9._-]+\/datasets$/, allow: 'GET, HEAD, POST' },
  { path: /^\/api\/projects\/[A-Za-z0-9._-]+\/(open|view|datasets\/(import-materials|important|[A-Za-z0-9._-]+\/restore-working))$/, allow: 'POST' },
  { path: /^\/api\/projects\/[A-Za-z0-9._-]+(?:\/datasets\/[A-Za-z0-9._-]+|\/graphs\/graph_[a-f0-9]{24})?$/, allow: 'GET, HEAD' },
]

export default {
  async fetch(request: Request, env: Environment): Promise<Response> {
    const result = await dispatch(request, env)
    const response = new Response(request.method === 'HEAD' ? null : result.body, {status: result.status})
    for (const name of ['content-type', 'content-disposition', 'allow', 'retry-after']) {
      const value = result.headers.get(name)
      if (value !== null) response.headers.set(name, value)
    }
    response.headers.set('X-Content-Type-Options', 'nosniff')
    response.headers.set('Cache-Control', 'private, no-store')
    // Never give the browser an Access service session or other upstream cookies.
    const headers = result.headers as Headers & { getAll(name: string): string[] }
    const cookies = headers.getSetCookie?.() ?? headers.getAll('Set-Cookie')
    for (const cookie of cookies) {
      if (cookie.startsWith('blankpage_session=')) response.headers.append('Set-Cookie', cookie)
    }
    return response
  },
}

async function dispatch(request: Request, env: Environment): Promise<Response> {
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
  const backend = env.BLANKPAGE_BACKEND
  if (!backend && !env.API_ORIGIN && env.PUBLIC_DEMO === 'true' && !env.GATEWAY_SECRET) {
    return publicApi(incoming, request.method)
  }
  if (!env.GATEWAY_SECRET || !/^[a-f0-9]{64}$/.test(env.GATEWAY_SECRET)) {
    return Response.json({ error: 'The API service is unavailable.' }, { status: 503 })
  }

  const headers = new Headers()
  headers.set('X-BlankPage-Gateway', env.GATEWAY_SECRET)
  let target: URL
  if (backend) {
    // The VPC Service pins the connector, host and port. Never use global fetch here.
    target = new URL(incoming.pathname + incoming.search, 'http://127.0.0.1:8000')
  } else {
    const origin = URL.parse(env.API_ORIGIN ?? '')
    if (!env.ACCESS_CLIENT_ID || !env.ACCESS_CLIENT_SECRET ||
        !/^[\x21-\x7e]+$/.test(env.ACCESS_CLIENT_ID) || !/^[\x21-\x7e]+$/.test(env.ACCESS_CLIENT_SECRET) ||
        origin?.protocol !== 'https:' || origin.origin !== env.API_ORIGIN || origin.origin === incoming.origin ||
        origin.port || !origin.hostname.includes('.') || origin.hostname.endsWith('.hf.space') ||
        origin.hostname.endsWith('.trycloudflare.com')) {
      return Response.json({ error: 'The API service is unavailable.' }, { status: 503 })
    }
    target = new URL(incoming.pathname + incoming.search, origin.origin)
    headers.set('CF-Access-Client-Id', env.ACCESS_CLIENT_ID)
    headers.set('CF-Access-Client-Secret', env.ACCESS_CLIENT_SECRET)
  }
  const sessions = request.headers.get('cookie')?.split(';')
    .map(item => item.trim()).filter(item => item.startsWith('blankpage_session='))
  if (sessions?.length === 1) headers.set('cookie', sessions[0])
  for (const name of ['content-type', 'origin', 'x-blankpage-language']) {
    const value = request.headers.get(name)
    if (value !== null) headers.set(name, value)
  }
  try {
    const init: RequestInit = {
      method: request.method, headers, body: request.body, redirect: 'manual', cache: 'no-store',
    }
    const upstream = backend ? await backend.fetch(target.href, init) : await fetch(target, init)
    if (upstream.status >= 500 || (upstream.status >= 300 && upstream.status < 400) ||
        upstream.headers.get('content-type')?.toLowerCase().includes('text/html')) {
      return Response.json({ error: 'The API service is unavailable.' }, { status: 502 })
    }
    return upstream
  } catch {
    return Response.json({ error: 'The API service is unavailable.' }, { status: 502 })
  }
}
