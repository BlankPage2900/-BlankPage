import { useText } from './language'
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'

type Identity = { user_id: string; username: string }
type Phase = 'checking' | 'guest' | 'active' | 'failed' | 'signing-in' | 'signing-out' | 'locked'
type State = { phase: Phase; user?: Identity; message?: string }
const pendingKey = 'blankpage.logoutPending'
const channelName = 'blankpage.session'

// Only a lock flag and invalidations cross tabs. The browser owns the HttpOnly cookie.
function pending() {
  try { return localStorage.getItem(pendingKey) === '1' } catch { return false }
}

async function request(method: 'GET' | 'POST' | 'DELETE', signal: AbortSignal, body?: string) {
  return fetch('/api/session', {
    method, credentials: 'same-origin', cache: 'no-store', redirect: 'error',
    signal: AbortSignal.any([signal, AbortSignal.timeout(8000)]),
    ...(body ? { body, headers: { 'Content-Type': 'application/json' } } : {}),
  })
}

async function identity(response: Response): Promise<Identity> {
  if (response.status !== 200) throw new Error()
  const data = await response.json()
  if (typeof data?.user_id !== 'string' || !data.user_id ||
      typeof data.username !== 'string' || !data.username) throw new Error()
  return { user_id: data.user_id, username: data.username }
}

export function useSession(preview: boolean) {
  const [state, setState] = useState<State>({ phase: preview ? 'guest' : 'checking' })
  const current = useRef<AbortController | null>(null)
  const channel = useRef<BroadcastChannel | null>(null)
  const writing = useRef(false)
  const locked = useRef(false)
  const begin = useCallback(() => {
    current.current?.abort()
    current.current = new AbortController()
    return current.current.signal
  }, [])

  const check = useCallback(async (reset = false) => {
    if (preview || writing.current) return
    const signal = begin()
    if (pending() || locked.current) {
      setState({ phase: 'locked' })
      return
    }
    setState(old => !reset && old.phase === 'guest' ? old :
      { phase: 'checking', user: reset ? undefined : old.user })
    try {
      const response = await request('GET', signal)
      const user = response.status === 401 ? undefined : await identity(response)
      if (signal.aborted) return
      setState(user ? { phase: 'active', user } : { phase: 'guest' })
    } catch {
      if (!signal.aborted) setState(old => ({ phase: 'failed', user: old.user }))
    }
  }, [begin, preview])

  useEffect(() => {
    if (preview) return
    const sync = () => {
      locked.current = pending()
      void check(true)
    }
    const storage = (event: StorageEvent) => {
      if (event.key === pendingKey || event.key === channelName) sync()
    }
    const hide = () => {
      if (!writing.current && !pending()) {
        current.current?.abort()
        setState(old => old.user ? { phase: 'checking', user: old.user } : old)
      }
    }
    const visible = () => document.hidden ? hide() : void check()
    const restore = (event: PageTransitionEvent) => { if (event.persisted) void check() }
    try {
      channel.current = new BroadcastChannel(channelName)
      channel.current.onmessage = sync
    } catch { /* Use storage events where BroadcastChannel is unavailable. */ }
    window.addEventListener('storage', storage)
    window.addEventListener('pageshow', restore)
    window.addEventListener('pagehide', hide)
    document.addEventListener('visibilitychange', visible)
    void check()
    return () => {
      current.current?.abort()
      channel.current?.close()
      window.removeEventListener('storage', storage)
      window.removeEventListener('pageshow', restore)
      window.removeEventListener('pagehide', hide)
      document.removeEventListener('visibilitychange', visible)
    }
  }, [check, preview])

  const notify = useCallback(() => {
    if (channel.current) channel.current.postMessage('recheck')
    else {
      try { localStorage.setItem(channelName, String(Date.now())) } catch { /* Recheck on return. */ }
    }
  }, [])

  async function login(username: string, password: string) {
    if (preview || state.phase !== 'guest' || writing.current || pending()) return
    writing.current = true
    const signal = begin()
    setState({ phase: 'signing-in' })
    try {
      const result = await request('POST', signal, JSON.stringify({ username: username.trim(), password }))
      if ([401, 403, 422].includes(result.status)) {
        const message = result.status === 403 ? 'Sign-in is not permitted from this site.' :
          result.status === 422 ? 'Check the username and password fields.' :
          import.meta.env.MODE === 'pilot' ? 'Incorrect username or pilot code.' : 'Incorrect username or password.'
        setState({ phase: 'guest', message })
        return
      }
      const expected = await identity(result)
      const user = await identity(await request('GET', signal))
      if (expected.user_id !== user.user_id || pending()) throw new Error()
      // Keep the task landing page for sign-ins initiated from the engineering workspace.
      const engineering = window.history.state?.destination?.creator === true
      window.history.replaceState(null, '', engineering ? '#task-panel' : '#conversation')
      setState({ phase: 'active', user })
      notify()
    } catch {
      if (!signal.aborted) {
        setState({ phase: 'failed', message: 'Login could not be confirmed. Check your session before trying again.' })
        notify()
      }
    } finally {
      writing.current = false
    }
  }

  async function logout() {
    if (preview || writing.current || (!state.user && state.phase !== 'locked')) return
    writing.current = true
    const signal = begin()
    locked.current = true
    try { localStorage.setItem(pendingKey, '1') } catch { /* Keep the in-memory lock. */ }
    setState({ phase: 'signing-out' })
    window.history.replaceState(null, '', '#sign-in')
    notify()
    try {
      const result = await request('DELETE', signal)
      if (!result.ok || (await result.json()).signed_out !== true ||
          (await request('GET', signal)).status !== 401) throw new Error()
      try { localStorage.removeItem(pendingKey) } catch { /* Storage may be disabled. */ }
      locked.current = false
      setState({ phase: 'guest' })
      notify()
    } catch {
      if (!signal.aborted) setState({ phase: 'locked' })
    } finally {
      writing.current = false
    }
  }

  const expired = useCallback(() => {
    if (writing.current) return
    current.current?.abort()
    setState({ phase: 'guest', message: 'Your session ended. Sign in again.' })
    notify()
  }, [notify])

  return { ...state, preview, login, logout, expired, retry: () => check() }
}

export type Session = ReturnType<typeof useSession>

export function SessionPrompt({ session, signIn }: { session: Session; signIn: () => void }) {
  const t = useText()
  if (session.preview) return <p>{t("Personal data is unavailable in preview.")}</p>
  if (session.phase === 'checking') return <p role="status">{t("Checking session…")}</p>
  if (session.phase === 'failed') return <>
    <p role="alert">{t(session.message ?? 'Unable to check your session.')}</p>
    <button type="button" onClick={session.retry}>{t("Retry session check")}</button>
  </>
  return <>
    <p role={session.message ? 'alert' : 'status'}>{t(session.message ?? 'Sign in to view your account, projects and tasks.')}</p>
    <button type="button" onClick={signIn}>{t("Sign in")}</button>
  </>
}

export function Login({ session, back }: { session: Session; back: () => void }) {
  const t = useText()
  const password = useRef<HTMLInputElement>(null)
  const busy = session.phase === 'signing-in'
  useEffect(() => {
    if (session.message && !busy) password.current?.focus()
  }, [busy, session.message])
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    void session.login(String(form.get('username')), String(form.get('password')))
    if (password.current) password.current.value = ''
  }
  return <div className="entry-form">
    <form onSubmit={submit} aria-busy={busy}>
      {import.meta.env.MODE === 'pilot' && <p>{t('Pilot accounts only. Use your 64-character code. Public registration is closed.')}</p>}
      <label>{t("Username")}<input name="username" autoComplete="username" required maxLength={100} disabled={busy} /></label>
      <label>{t(import.meta.env.MODE === 'pilot' ? 'Pilot access code' : 'Password')}<input name="password" ref={password} type="password" autoComplete="current-password"
        required maxLength={256} disabled={busy} /></label>
      {session.message && <p role="alert">{t(session.message)}</p>}
      <button disabled={busy} type="submit">{t(busy ? 'Signing in…' : 'Login')}</button>
    </form>
    <button type="button" disabled={busy} onClick={back}>{t("Back")}</button>
  </div>
}
