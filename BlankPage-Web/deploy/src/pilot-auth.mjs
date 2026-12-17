import { parse } from './chat.mjs'
// Only high-entropy generated access codes are accepted. Never hash human passwords here.
const lifetime = 8 * 60 * 60
const cookieName = '__Host-bp_pilot'
const hex = bytes => Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('')
async function digest(value) {
  return hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))))
}
function token(request) {
  const pair = request.headers.get('Cookie')?.split(/;\s*/).find(v=>v.startsWith(cookieName+'='))
  const value = pair?.slice(cookieName.length+1)
  return /^[a-f0-9]{64}$/.test(value ?? '') ? value : null
}
function respond(status, data = {}, value) {
  const headers = new Headers({'Cache-Control':'no-store'})
  if (value !== undefined) headers.set('Set-Cookie', cookieName+'='+value+
    '; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age='+(value ? lifetime : 0))
  return Response.json(data,{status, headers})
}
export async function pilotIdentity(request, db) {
  const value = token(request)
  if (!value) return null
  return db.prepare(`SELECT a.user_id,a.username,a.chat_enabled
    FROM pilot_sessions s JOIN pilot_accounts a ON a.user_id=s.user_id
    WHERE s.token_hash=? AND s.expires_at>unixepoch() AND a.enabled=1`)
    .bind(await digest(value)).first()
}
export async function pilotSession(request, db) {
  const method = request.method
  if (!['GET','POST','DELETE'].includes(method)) return respond(405)
  if (method !== 'GET' && request.headers.get('Origin') !== new URL(request.url).origin)
    return respond(403)
  if (!db) return respond(503)
  try {
    if (method === 'GET') {
      const user = await pilotIdentity(request, db)
      return user ? respond(200,{user_id:user.user_id,username:user.username}) : respond(401)
    }
    const previous = token(request)
    const revoke = db.prepare('DELETE FROM pilot_sessions WHERE token_hash=?')
      .bind(previous ? await digest(previous) : '')
    if (method === 'DELETE') {
      await revoke.run()
      return respond(200,{signed_out:true},'')
    }
    if (request.headers.get('Content-Type')?.split(';')[0] !== 'application/json') return respond(415)
    const input = await parse(request).catch(()=>null)
    if (typeof input?.username !== 'string' || !/^[a-zA-Z0-9_-]{3,40}$/.test(input.username) ||
        typeof input.password !== 'string' || !/^[a-f0-9]{64}$/.test(input.password)) return respond(401)
    const account = await db.prepare('SELECT user_id,username FROM pilot_accounts WHERE username=? AND code_hash=? AND enabled=1')
      .bind(input.username,await digest(input.password)).first()
    if (!account) return respond(401)
    const value = hex(crypto.getRandomValues(new Uint8Array(32)))
    await db.batch([revoke,db.prepare('DELETE FROM pilot_sessions WHERE expires_at<=unixepoch()'),
      db.prepare('INSERT INTO pilot_sessions(token_hash,user_id,expires_at) VALUES (?,?,unixepoch()+?)')
        .bind(await digest(value),account.user_id,lifetime)])
    return respond(200,account,value)
  } catch { return respond(503) }
}
