import worker from './worker.ts'
import { chat } from './chat.mjs'
import { pilotSession, pilotIdentity } from './pilot-auth.mjs'
import roles from '../.wrangler/chat-roles.json'

export default {
  fetch(request: Request, env: { CHAT_DB?: unknown; GEMINI_API_KEY_MAIN?: string }) {
    const path = new URL(request.url).pathname
    if (path === '/api/session') return pilotSession(request, env.CHAT_DB)
    if (path === '/api/chat') return chat(request, env, roles, pilotIdentity)
    // This pilot uses an independent identity store. Never proxy its cookies.
    return worker.fetch(request, { PUBLIC_DEMO: 'true' })
  }
}
