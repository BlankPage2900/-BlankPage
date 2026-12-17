import { useRef, useState } from 'react'
import { useLanguage, useText } from './language'
import type { Navigate } from './screens'
import type { Draft } from './PlatformViews'

export const sandbox = import.meta.env.MODE === 'sandbox' && location.hostname === '127.0.0.1'

async function post(path: string, body: object) {
  const res = await fetch('/api/test/' + path, {
    method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(body),
    signal: AbortSignal.timeout(path === 'chat/send' ? 40000 : 10000), redirect: 'error'
  })
  if (!res.ok) throw res.status
  return res.json()
}

export function TestRegister({go}: {go: Navigate}) {
  const t = useText(), zh = useLanguage() === 'zh'
  const [busy, wait] = useState(false)
  const [error, show] = useState('')
  return <div className="entry-form">
    <p>{zh ? '仅限本机测试。请使用虚构资料，服务结束后清除。条款为草稿。' : 'Local test only. Use fictional details. Data clears when the server shuts down normally. Terms are a draft.'}</p>
    <form onSubmit={async e => {
      e.preventDefault()
      const data = new FormData(e.currentTarget)
      const password = data.get('password')
      if (password !== data.get('confirm')) return show(t('Passwords do not match. Enter the same password in both fields.'))
      wait(true)
      try {
        await post('register', {username:data.get('username'), password, agreed:data.has('agreed')})
        go('sign-in')
      } catch (status) {
        show(status === 409 ? (zh ? '用户名已使用。' : 'Username taken.') : (zh ? '注册失败，请重试。' : 'Registration failed. Try again.'))
      } finally { wait(false) }
    }}>
      <label>{t('Username')}<input name="username" required maxLength={100} autoComplete="off" /></label>
      <label>{t('Password')}<input name="password" required type="password" maxLength={256} autoComplete="new-password" /></label>
      <label>{t('Confirm password')}<input name="confirm" required type="password" autoComplete="new-password" /></label>
      <button type="button" onClick={()=>go('terms')}>{t('Terms & Conditions')}</button>
      <label className="check-field"><input required name="agreed" type="checkbox" />{zh ? '我已阅读草稿，仅创建测试账号。' : 'I reviewed the draft and am creating a test account only.'}</label>
      {error && <p role="alert">{error}</p>}
      <button disabled={busy}>{t('Register')}</button>
    </form>
    <button type="button" onClick={()=>go('welcome')}>{t('Back')}</button>
  </div>
}

export function TestComposer({label,agent,draft,setDraft}: Draft & {label:string;agent:string}) {
  const zh = useLanguage() === 'zh', t = useText()
  const file = useRef<HTMLInputElement>(null)
  const [name, select] = useState('')
  const [busy, wait] = useState(false)
  const [receipt, show] = useState('')
  const [reply, answer] = useState('')
  const live = location.port === '64438'
  async function ask() {
    const payload = {agent, text:draft.trim()}
    if (!payload.text || name || busy) return
    wait(true)
    show('')
    try {
      const {approval} = await post('chat/prepare', payload)
      if (!window.confirm(zh
        ? '仅授权本次向 Google Gemini 发送当前文字和角色指令。可能计费，Google 可能保留或使用内容。请勿发送私人资料。确认发送？'
        : 'Allow this one message and the character instructions to go to Google Gemini? Charges may apply. Google may retain or use the content. Avoid private data.')) return
      const result = await post('chat/send', {...payload, approval, confirm:true})
      if (result.agent !== agent || !result.reply) throw Error()
      answer(payload.text + '\n\n' + agent + ' · Gemini\n' + result.reply)
      setDraft('')
    } catch (status) {
      show(status === 401 ? (zh ? '请重新登录。' : 'Sign in again.') :
        status === 403 ? (zh ? '授权失效，请重新确认。' : 'Approval invalid. Confirm again.') :
        status === 503 ? (zh ? '请检查 Gemini 配置。' : 'Check Gemini configuration.') :
        (zh ? '未收到回复。请检查网络和额度，草稿已保留。' : 'No reply. Check connectivity and quota. Draft kept.'))
    } finally { wait(false) }
  }
  async function send() {
    const attachment = file.current?.files?.[0]
    if (attachment && attachment.size > 4096) return show(zh ? '请选用 4 KB 以内的测试文件。' : 'Choose a test file up to 4 KB.')
    wait(true)
    show('')
    try {
      const content = attachment ? btoa(String.fromCharCode(...new Uint8Array(await attachment.arrayBuffer()))) : ''
      const result = await post('message', {agent, text:draft.trim(), content})
      if (result.agent !== agent) throw Error()
      show(agent + (zh ? ' 本机已收到，字符数 ' : ' local receipt · characters ') + result.length + ' · ' + result.bytes + ' B')
      setDraft('')
      select('')
      if (file.current) file.current.value = ''
    } catch (status) {
      show(status === 401 ? (zh ? '请重新登录。' : 'Sign in again.') : (zh ? '发送失败，请重试。' : 'Send failed. Retry.'))
    } finally { wait(false) }
  }
  return <>
    {reply && <div role="log" tabIndex={0} style={{maxHeight:'28dvh',overflow:'auto',whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{reply}</div>}
    <p className="availability">{live ? (zh ? 'Gemini 只接收本次文字和角色指令。附件仅本机测试，最多 4 KB。' : 'Gemini gets this message and role instructions only. Files stay local, up to 4 KB.') :
      zh ? '本机收件测试，无 AI 回复。仅用测试文件，最多 4 KB。' : 'Local receipt only. No AI reply. Test files up to 4 KB.'}</p>
    <div role="status">{receipt}</div>
    {name && <button disabled={busy} onClick={()=>{select(''); if(file.current) file.current.value=''}}>{name} ×</button>}
    <div className="composer">
      <button disabled={busy} onClick={()=>file.current?.click()}>{t('Attach')}</button>
      <input hidden type="file" ref={file} onChange={e=>select(e.target.files?.[0]?.name || '')}/>
      <textarea disabled={busy} rows={1} aria-label={label} placeholder={label} maxLength={1000} value={draft} onChange={e=>setDraft(e.target.value)}/>
      <button disabled={busy || (!draft.trim() && !name)} onClick={send}>{live ? (zh ? '本机测试' : 'Local test') : busy ? '…' : t('Send')}</button>
    </div>
    {live && <button disabled={busy || !!name || !draft.trim()} onClick={ask}>{busy ? '…' : zh ? '发送给 Gemini' : 'Send to Gemini'}</button>}
  </>
}
