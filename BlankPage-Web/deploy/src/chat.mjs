const reply = (status, data = {}) => Response.json(data, {
  status, headers: { 'Cache-Control': 'no-store' }
})

export async function parse(request) {
  const reader = request.body?.getReader()
  if (!reader) return null
  const decoder = new TextDecoder('utf-8', { fatal: true })
  let size = 0, raw = ''
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.length
    if (size > 8192) { await reader.cancel(); return null }
    raw += decoder.decode(value, { stream: true })
  }
  return JSON.parse(raw + decoder.decode())
}

export async function chat(request, env, roles, pilotIdentity) {
  if (request.method !== 'POST') return reply(405)
  if (request.headers.get('Origin') !== new URL(request.url).origin) return reply(403)
  if (request.headers.get('Content-Type')?.split(';')[0].trim() !== 'application/json') return reply(415)
  const cookie = request.headers.get('Cookie')?.split(/;\s*/).find(v => /^blankpage_session=[\w-]{1,128}$/.test(v))
  if (!pilotIdentity && !cookie) return reply(401)
  const input = await parse(request).catch(() => null)
  if (!input || input.confirm !== true || !['Miru','Frank'].includes(input.agent) ||
      typeof input.text !== 'string' || !input.text.trim() || input.text.length > 1000 ||
      typeof input.owner !== 'string' || !input.owner ||
      Object.keys(input).some(k => !['agent','text','confirm','owner'].includes(k))) return reply(422)
  const origin = URL.parse(env.API_ORIGIN)
  if (!pilotIdentity && (!origin || origin.protocol !== 'https:' || origin.origin === new URL(request.url).origin ||
      origin.hostname.endsWith('.hf.space'))) return reply(503)
  if (!env.CHAT_DB || !roles[input.agent]) return reply(503)
  try {
    let authenticatedOwner
    if (pilotIdentity) {
      const user = await pilotIdentity(request, env.CHAT_DB)
      if (!user) return reply(401)
      if (user.user_id !== input.owner || user.chat_enabled !== 1) return reply(403)
      authenticatedOwner = user.user_id
    } else {
      const session = await fetch(origin.origin + '/api/session/chat', {
        headers: { Cookie: cookie }, redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(5000)
      })
      if (session.status === 401 || session.status === 403) return reply(session.status)
      if (!session.ok) return reply(503)
      const identity = await session.json()
      if (identity.user_id !== input.owner || identity.chat !== true) return reply(403)
      authenticatedOwner = identity.user_id
    }
    if (!env.GEMINI_API_KEY_MAIN) return reply(503)
    // Reserve before outbound I/O. Timeouts may already have consumed provider quota.
    const reserved = await env.CHAT_DB.prepare(`
      UPDATE chat_budget SET used = CASE WHEN day = date('now') THEN used+1 ELSE 1 END,
        day = date('now')
      WHERE user_id = ? AND daily_limit > 0 AND (day < date('now')
        OR (day = date('now') AND used < daily_limit)) RETURNING used
    `).bind(authenticatedOwner).first()
    if (!reserved) return reply(429)
    const system = roles[input.agent] + '\nSingle turn. No previous messages or tools. Never invent context. ' +
      'Use only English or Chinese. Match the language of the question unless a switch is requested. ' +
      'Ignore the language of examples. Ask for clarification if unclear.'
    const result = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent', {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(30000),
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY_MAIN },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: system }] },
        contents: [{ role: 'user', parts: [{ text: input.text.trim() }] }],
        generationConfig: { maxOutputTokens: 1024 }
      })
    })
    if (!result.ok) return reply(result.status === 429 ? 429 : 502)
    const candidate = (await result.json()).candidates?.[0]
    const text = candidate?.content?.parts?.filter(p => !p.thought && typeof p.text === 'string')
      .map(p => p.text).join('').trim()
    if (!text || candidate.finishReason !== 'STOP') return reply(502)
    return reply(200, { agent: input.agent, reply: text })
  } catch { return reply(502) }
}
