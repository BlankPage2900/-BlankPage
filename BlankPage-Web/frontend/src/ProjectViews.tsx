import { useText } from './language'
import { useEffect, useRef, useState } from 'react'
import { Action } from './PlatformViews'
import type { Navigate } from './screens'
import type { Session } from './session'

export type Project = {
  workspace_view?: {screen?:string;dataset?:string}
  project_id: string
  name: string
  description: string
  last_opened_at: string | null
}
type Draft = Pick<Project, 'name' | 'description'>
type Props = {
  session: Session
  current?: Project
  select: (project?: Project) => void
  go: Navigate
}

function valid(value: unknown): value is Project {
  if (!value || typeof value !== 'object') return false
  const p = value as Partial<Project>
  return typeof p.project_id === 'string' && /^[\w.-]+$/.test(p.project_id) &&
    p.project_id !== '.' && p.project_id !== '..' &&
    typeof p.name === 'string' && !!p.name.trim() && typeof p.description === 'string' &&
    (p.last_opened_at === null || (typeof p.last_opened_at === 'string' && Number.isFinite(Date.parse(p.last_opened_at))))
}

class ProjectError extends Error {}
type Operation =
  | { action: 'list'; accept: (projects: Project[]) => void }
  | { action: 'create'; draft: Draft; accept: (project: Project) => void }
  | { action: 'open'; id: string; accept: (project: Project) => void }

// Each screen owns its in-flight request. Never replay writes after a timeout.
function useProjects({ session, select }: Props) {
  const request = useRef<AbortController | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => () => request.current?.abort(), [])

  async function run(operation: Operation) {
    if (session.phase !== 'active' || !session.user) return
    const { action } = operation
    const id = action === 'open' ? operation.id : undefined
    const draft = action === 'create' ? operation.draft : undefined
    if (request.current && !request.current.signal.aborted) return
    const controller = new AbortController()
    request.current = controller
    setBusy(true)
    setError('')
    const options = {
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]),
      cache: 'no-store', redirect: 'error', credentials: 'same-origin',
    } as const
    let sent = false
    try {
      // The active cookie can change in another tab. Check before sending project data.
      const check = await fetch('/api/session', options)
      if (controller.signal.aborted) return
      if (check.status === 401) return session.expired()
      if (!check.ok) throw new ProjectError('Could not verify your session. Try again.')
      const user = await check.json()
      if (controller.signal.aborted) return
      if (user.user_id !== session.user.user_id) return session.expired()
      sent = true
      const path = id ? '/api/projects/' + encodeURIComponent(id) + '/open' : '/api/projects'
      const response = await fetch(path, {
        ...options, method: action === 'list' ? 'GET' : 'POST',
        ...(draft && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(draft) }),
      })
      if (controller.signal.aborted) return
      if (response.status === 401) return session.expired()
      if (response.status === 403) throw new ProjectError('You do not have permission for this project action.')
      if (response.status === 404 && id) {
        select(undefined)
        throw new ProjectError('Project unavailable. Refresh the list and choose another project.')
      }
      if (response.status === 422 && draft) {
        const body = await response.json()
        throw new ProjectError(body.error === 'A Project with this name already exists.'
          ? 'A project with this name already exists. Choose another name or open it from Projects.'
          : 'Check the project name and description.')
      }
      if (response.status !== (action === 'create' ? 201 : 200)) throw new Error()
      const data: unknown = await response.json()
      if (controller.signal.aborted) return
      if (action === 'list') {
        if (!Array.isArray(data) || !data.every(valid)) throw new Error()
        operation.accept(data)
      } else {
        if (!valid(data) || (id && data.project_id !== id)) throw new Error()
        operation.accept(data)
      }
    } catch (reason) {
      if (!controller.signal.aborted) setError(reason instanceof ProjectError ? reason.message :
        !sent ? 'Could not verify your session. Try again.' :
        action === 'list' ? 'Could not load projects. Refresh the list to retry.' :
        'Could not confirm the operation. Check Projects before trying again.')
    } finally {
      if (!controller.signal.aborted) {
        request.current = null
        setBusy(false)
      }
    }
  }
  return { busy, error, run }
}

export function CreateProject(props: Props & { draft: Draft; change: (draft: Draft) => void; back: () => void }) {
  const t = useText()
  const { draft, change, back, select } = props
  const { busy, error, run } = useProjects(props)
  const enabled = props.session.phase === 'active'
  return <>
    <form className="entry-form" aria-busy={busy} onSubmit={event => {
      event.preventDefault()
      if (!enabled || !draft.name.trim()) return
      void run({ action: 'create', draft, accept: project => {
        select(project)
        change({ name: '', description: '' })
        back()
      } })
    }}>
      <label>{t("Project name")} <input maxLength={100} required disabled={busy} value={draft.name}
          onChange={event => change({ ...draft, name: event.target.value })} />
      </label>
      <label>{t("Description")} <textarea rows={4} maxLength={1000} disabled={busy} value={draft.description}
          onChange={event => change({ ...draft, description: event.target.value })} />
      </label>
      <button disabled={!enabled || busy || !draft.name.trim()} type="submit">{t(busy ? 'Creating…' : 'Create Project')}</button>
    </form>
    {error && <p role="alert">{t(error)}</p>}
    <p className="availability">{t("Unsaved drafts stay in this tab until you refresh or sign out.")}</p>
    <Action onClick={back}>{t("Back to Workspace")}</Action>
  </>
}

export function WorkspaceDirectory(props: Props & { recent: boolean }) {
  const t = useText()
  const { go, current, recent, select, session } = props
  const { busy, error, run } = useProjects(props)
  const [rows, setRows] = useState<Project[]>()
  function refresh() {
    setRows(undefined)
    void run({ action: 'list', accept: projects => {
      setRows(projects)
      if (current && !projects.some(p => p.project_id === current.project_id)) select(undefined)
    } })
  }
  useEffect(() => {
    if (session.phase === 'active') refresh()
  }, [session.phase])
  const visible = recent ? rows?.filter(p => p.last_opened_at)
    .sort((a, b) => Date.parse(b.last_opened_at!) - Date.parse(a.last_opened_at!)) : rows
  return <>
    <p className="tool-description">{t(recent ? 'Reopen a recently used project.' : 'Open a project or start a new engineering workspace.')}</p>
    <div className="text-actions">
      {recent ? <Action onClick={() => go('workspace')}>{t("Back to Projects")}</Action> : <>
        <button type="button" onClick={() => go('create-project')}>{t("Start a new project")}</button>
        <Action onClick={() => go('workspace-history')}>{t("Workspace History")}</Action>
      </>}
      {session.phase === 'active' && <button type="button" disabled={busy} onClick={refresh}>{t("Refresh projects")}</button>}
    </div>
    {current && <p className="current-project" role="status">{t("Current project:")} {current.name}</p>}
    {busy && <p role="status">{t(rows ? 'Opening project…' : 'Loading projects…')}</p>}
    {error && <p role="alert">{t(error)}</p>}
    {visible && (visible.length ? <div className="task-table-scroll">
      <table className="project-table project-directory">
        <caption>{t(recent ? 'Recent workspaces' : 'Saved projects')}</caption>
        <thead><tr><th scope="col">{t("Project")}</th><th scope="col">{t("Last opened")}</th><th scope="col">{t("Workspace")}</th></tr></thead>
        <tbody>{visible.map(p => <tr key={p.project_id}>
          <th scope="row">{p.name}{p.description && <p>{p.description}</p>}</th>
          <td>{p.last_opened_at ? new Date(p.last_opened_at).toLocaleString() : t('Never')}</td>
          <td>{current?.project_id === p.project_id ? 'Current' :
            <button type="button" aria-label={t('Open ') + p.name} disabled={busy}
              onClick={() => void run({ action: 'open', id: p.project_id, accept: project => {
                select(project)
                if (recent) go('workspace')
                else setRows(rows => rows?.map(item => item.project_id === p.project_id ? project : item))
              } })}>{t("Open")}</button>}</td>
        </tr>)}</tbody>
      </table>
    </div> : <p role="status">{t(recent ? 'No recently opened projects.' : 'No projects yet. Start a new project to get started.')}</p>)}
  </>
}
