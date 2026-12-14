// Isolated review bootstrap. No production API proxy, account store or model credentials.
interface ReviewEnvironment {
  ASSETS: { fetch(request: Request): Promise<Response> }
}

export default {
  async fetch(request: Request, env: ReviewEnvironment): Promise<Response> {
    const url = new URL(request.url)
    const headers = { 'Cache-Control': 'no-store' }
    if (url.pathname === '/api/review/status' && request.method === 'GET') {
      return Response.json({ stage: 'preview', inference: false, registration: false }, { headers })
    }
    if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
      return Response.json({ error: 'Preview only. Service not connected.' }, { status: 403, headers })
    }
    if (!['GET', 'HEAD'].includes(request.method)) return new Response(null, { status: 405 })
    if (url.pathname === '/index.html' || (url.pathname === '/' && url.search !== '?preview=1')) {
      return new Response(null, { status: 302, headers: { ...headers, Location: '/?preview=1' } })
    }
    return env.ASSETS.fetch(request)
  }
}
