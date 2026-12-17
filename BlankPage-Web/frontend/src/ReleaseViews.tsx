import { useEffect, useState, type ReactNode } from 'react'
import { useLanguage, useText } from './language'
import type { Session } from './session'
import type { Project } from './ProjectViews'
import type { Navigate, Screen } from './screens'

export const integrated = ['production', 'development'].includes(import.meta.env.MODE)

const projectScreens = ['dataset','project-files','models','prediction','graphs','planning']
export function Bookmark({session,project,dataset,screen,go,choose,save}:{
  session:Session;project:Project;dataset:string;screen:Screen;go:Navigate
  choose:(id:string)=>void;save:(p:Project)=>void
}) {
  const {api,run,busy,zh,feedback} = useRequest(session)
  const [saved,done] = useState(false)
  const view = project.workspace_view
  if (screen==='workspace' || screen==='workspace-history') {
    if (!view?.screen || !projectScreens.includes(view.screen)) return null
    return <button onClick={()=>{choose(view.dataset??'');go(view.screen as Screen)}}>
      {zh?'继续上次保存的工作':'Resume saved view'} · {project.name}</button>
  }
  if (!projectScreens.includes(screen)) return null
  return <div>{feedback}<button disabled={busy} onClick={()=>void run(async()=>{
    done(false)
    const workspace_view = await api<Project['workspace_view']>('projects/'+project.project_id+'/view',{dataset,screen})
    save({...project,workspace_view})
    done(true)
  })}>{zh?'保存当前视图':'Save workspace view'}</button>
    {saved && <span role="status">{zh?'已保存':'View saved'}</span>}</div>
}

export function useRequest(session: Session) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const zh = useLanguage() === 'zh'
  async function api<T>(url: string, body?: object): Promise<T> {
    const result = await fetch('/api/' + url, {cache:'no-store', redirect:'error',
      signal: AbortSignal.timeout(60000), ...(body ? {method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify(body)} : {})})
    if (result.status === 401) session.expired()
    const data = await result.json()
    if (!result.ok) throw new Error(zh && data.error_zh || data.error || 'Request failed')
    return data
  }
  async function run(work: () => Promise<void>) {
    if (busy) return
    setBusy(true)
    setError('')
    try { await work() }
    catch (e) { setError(e instanceof Error && !(e instanceof TypeError) && !(e instanceof SyntaxError)
      ? e.message : zh ? '请求未确认，请刷新后检查。' : 'Request not confirmed. Refresh to check the result.') }
    finally { setBusy(false) }
  }
  return {api, run, busy, zh, feedback: <>{error && <p role="alert">{error}</p>}
    {busy && <p role="status">{zh ? '处理中…' : 'Working…'}</p>}</>}
}

type Progress = {chapter:string; positions:Record<string,number>; unlocked:string[]}
type Chapter = {id:string; topics:string[]; description:string}
export function Course({session, id}: {session:Session; id:string}) {
  const {api,run,busy,zh,feedback} = useRequest(session)
  const t = useText()
  const [state,set] = useState<{course: Chapter; progress:Progress}>()
  function load() {
    void run(async () => {
      const [curriculum, progress] = await Promise.all([api<{chapters:Chapter[]}>('learning/curriculum'), api<Progress>('learning/progress')])
      const course = curriculum.chapters.find(c => c.id === id)
      if (!course) throw Error('Unknown chapter')
      set({course, progress})
    })
  }
  useEffect(load, [id])
  const index = state?.progress.positions[id] ?? 0
  const unlocked = state?.progress.unlocked.includes(id)
  const current = state?.progress.chapter === id
  return <section>{feedback}
    {state && <>
      <p>{t(state.course.description)}</p>
      <p>{zh ? '学习进度' : 'Progress'} · {index} / {state.course.topics.length}</p>
      <ol>{state.course.topics.map((topic,i) => <li key={i}>{i < index && '✓ '}{t(topic)}</li>)}</ol>
      {!unlocked ? <p>{zh ? '完成序章后解锁。' : 'Complete the prologue to unlock this chapter.'}</p> :
        index < state.course.topics.length && <button disabled={busy} onClick={() => void run(async () => {
          const progress = await api<Progress>(current ? 'learning/understood' : 'learning/chapter', {chapter:id,index})
          set({...state,progress})
        })}>{current ? (zh ? '我已理解' : 'I understand') + ' · ' + t(state.course.topics[index]) :
          zh ? '开始本章' : 'Start chapter'}</button>}
    </>}
    <button disabled={busy} onClick={load}>{zh ? '刷新进度' : 'Refresh progress'}</button>
  </section>
}

function article(value:unknown):ReactNode {
  if (Array.isArray(value)) return value.map((part,i)=><div key={i}>{article(part)}</div>)
  if (value && typeof value === 'object') return Object.entries(value).map(([key,part]) =>
    <div key={key}><strong>{key}</strong>{article(part)}</div>)
  return <p style={{whiteSpace:'pre-wrap'}}>{String(value ?? '')}</p>
}

type Article = {title:string;content:unknown;source?:string}
export function Magazine({session}:{session:Session}) {
  const {api,run,busy,feedback,zh} = useRequest(session)
  const [items,set] = useState<Article[]>()
  function load() {
    void run(async () => {
      const data = await api<{magazines:Article[];fun_facts:Article[]}>('magazine')
      set([...data.magazines,...data.fun_facts])
    })
  }
  useEffect(load,[])
  return <section>{feedback}{items?.length === 0 && <p>{zh?'暂无已发布文章。':'No published articles yet.'}</p>}
    {items?.map((item,i)=><article key={i}><h3>{item.title}</h3>{article(item.content)}<small>{item.source}</small></article>)}
    <button disabled={busy} onClick={load}>{zh?'刷新':'Refresh articles'}</button></section>
}

type Permission = {allowed:boolean; ready:boolean; blocked:boolean}
export function Provider({session}:{session:Session}) {
  const {api,run,busy,feedback,zh} = useRequest(session)
  const [permission,set] = useState<Permission>()
  function load(){void run(async()=>set(await api<Permission>('chat/permission')))}
  useEffect(load,[])
  return <section className="settings-group"><h3>Google Gemini</h3>{feedback}
    <p>{zh?'仅发送确认过的单次消息和角色指令。可能产生费用，Google 可能保留或使用内容。':
      'Only confirmed messages and role instructions are sent. Charges may apply. Google may retain or use content.'}</p>
    {permission && <p>{permission.blocked ? (zh?'账号策略已禁止':'Blocked by account policy') :
      permission.ready ? (zh?'服务已配置':'Provider configured') : (zh?'服务未配置':'Provider not configured')}</p>}
    {permission && (permission.allowed || permission.ready && !permission.blocked) &&
      <button disabled={busy} onClick={()=>void run(async()=>set(await api<Permission>('chat/permission',
        {owner:session.user?.user_id, confirm:true, allowed:!permission.allowed})))}>
        {permission.allowed ? (zh?'撤销文字对话授权':'Revoke text chat access') : (zh?'授权文字对话':'Allow text chat')}</button>}
    <button disabled={busy} onClick={load}>{zh?'刷新状态':'Refresh provider status'}</button>
  </section>
}
