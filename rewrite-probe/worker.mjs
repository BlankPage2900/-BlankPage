// Bind TEST_ORIGIN to the exact isolated HTTPS site origin, without a trailing slash.
const limit = 256 * 1024
const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='
const policy = {'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}
const json = (body, status = 200, headers = {}) =>
  Response.json(body, {status, headers: {...policy, ...headers}})

async function sha(bytes) {
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))
  return Array.from(hash, x => x.toString(16).padStart(2,'0')).join('')
}

async function digest(request) {
  if (Number(request.headers.get('content-length')) > limit) return null
  const bytes = new Uint8Array(limit)
  let size = 0
  if (request.body) {
    const reader = request.body.getReader()
    for (;;) {
      const {value, done} = await reader.read()
      if (done) break
      if (size + value.length > limit) {
        await reader.cancel()
        return null
      }
      bytes.set(value, size)
      size += value.length
    }
  }
  return {size, sha256:await sha(bytes.subarray(0,size))}
}

export default {
  async fetch(request, env) {
    const {pathname: path, search} = new URL(request.url)
    const {method, headers} = request
    const origin = env.TEST_ORIGIN
    if (!origin || !/^https:\/\/[a-z0-9.-]+$|^http:\/\/localhost:\d+$/.test(origin))
      return json({error:'configuration'}, 503)
    if (!['GET','HEAD','POST','DELETE'].includes(method)) return json({error:'method'},405)
    if (['POST','DELETE'].includes(method) && headers.get('origin') !== origin)
      return json({error:'origin'},403)
    const base = {method, path, originMatched: headers.get('origin') === origin}
    const matches = (headers.get('cookie') || '').split(';').map(s=>s.trim())
      .filter(s=>s.startsWith('rewrite_probe='))
    const actor = matches.length === 1 && /^rewrite_probe=[AB]$/.test(matches[0])
      ? matches[0].slice(-1) : 'guest'
    if (path === '/api/session') {
      if (method === 'GET') return json({actor},actor === 'guest' ? 401 : 200)
      if (method === 'POST' || method === 'DELETE') {
        const next = method === 'DELETE' ? '' : search === '?actor=A' ? 'A' : search === '?actor=B' ? 'B' : null
        if (next === null) return json({error:'actor'},400)
        return json({...base, actor},200,{
          'Set-Cookie':'rewrite_probe='+next+'; Path=/api; Secure; HttpOnly; SameSite=Lax; Max-Age='+(next ? 300 : 0)
        })
      }
    }
    if (path === '/api/cache' && method === 'GET') return json({actor, id:crypto.randomUUID()})
    if (path === '/api/download' && ['GET','HEAD'].includes(method))
      return new Response(method === 'HEAD' ? null : Uint8Array.from(atob(png), c=>c.charCodeAt(0)),
        {headers:{...policy,'Content-Type':'image/png','Content-Disposition':'attachment; filename="probe.png"'}})
    if (path === '/api/status/502') return json({error:'synthetic'},502)
    if (['/api','/api/echo','/api/nested/example','/api/upload'].includes(path)) {
      const body = await digest(request)
      if (!body) return json({error:'size'},413)
      const params = new URLSearchParams(search)
      params.sort() // Stable by decoded name, retaining repeated values in arrival order.
      return json({...base,...body,queryHash:await sha(new TextEncoder().encode(search)),
        semanticQueryHash:await sha(new TextEncoder().encode(params.toString())),
        type:headers.get('content-type') === 'application/octet-stream' ? 'binary' :
          headers.get('content-type') === 'application/json' ? 'json' : 'other'})
    }
    return json({error:'unknown'},404)
  }
}
