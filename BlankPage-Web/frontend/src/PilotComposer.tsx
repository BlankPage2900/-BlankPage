import { useEffect, useRef, useState } from 'react'
import { useLanguage, useText } from './language'
import type { Draft } from './PlatformViews'

export function PilotComposer({ agent, owner, expire, draft, setDraft, remember, settings }: Draft & {
  agent: string; owner: string; expire: () => void; settings?:()=>void
}) {
  const zh = useLanguage() === 'zh', t = useText()
  const [result, show] = useState('')
  const [busy, wait] = useState(false)
  const active = useRef<AbortController | null>(null)
  useEffect(() => () => active.current?.abort(), [])
  async function send() {
    const text = draft.trim()
    if (!text || active.current || !window.confirm(zh
      ? '将本次文字与角色指令发送给 Google Gemini？可能计费，Google 可能保留或使用内容。请勿提交私人资料。'
      : 'Send this message and character instructions to Google Gemini? Charges may apply. Google may retain or use the content. Avoid private data.')) return
    const controller = new AbortController()
    active.current = controller
    wait(true)
    show('')
    try {
      const res = await fetch('/api/chat', {
        method:'POST', credentials:'same-origin', redirect:'error', cache:'no-store',
        signal:AbortSignal.any([controller.signal, AbortSignal.timeout(40000)]),
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({agent, owner, text, confirm:true})
      })
      if (controller.signal.aborted) return
      if (res.status === 401) return expire()
      if (!res.ok) throw res.status
      const data = await res.json()
      if (controller.signal.aborted) return
      if (data.agent !== agent || typeof data.reply !== 'string' || !data.reply.trim()) throw Error()
      const entry = text + '\n\n' + agent + ' · Gemini\n' + data.reply
      if (remember) remember(entry)
      else show(entry)
      setDraft('')
    } catch (error) {
      if (controller.signal.aborted) return
      show(error === 429 ? (zh ? '没有可用额度。' : 'No quota available.') :
        error === 403 ? (zh ? '请检查当前账号和 AI 权限。' : 'Check your account and AI permissions.') :
        (zh ? '未收到回复。草稿已保留，请检查服务状态。' : 'No reply. Draft kept. Check service availability.'))
    } finally {
      active.current = null
      wait(false)
    }
  }
  return <>
    <div role="status" style={{whiteSpace:'pre-wrap', maxHeight:'30dvh', overflow:'auto'}}>{result}</div>
    <p className="availability">{zh ? '单次对话，仅发送本次文字与角色指令。' : 'Single turn. Only this message and role instructions are sent.'}</p>
    <div className="composer">
      {settings && <button type="button" disabled={busy} onClick={settings}>{t("API Management")}</button>}
      <textarea rows={1} aria-label={agent} disabled={busy} maxLength={1000} value={draft} onChange={e=>setDraft(e.target.value)} />
      <button disabled={busy || !draft.trim()} onClick={send}>{busy ? '…' : t('Send')}</button>
    </div>
  </>
}
