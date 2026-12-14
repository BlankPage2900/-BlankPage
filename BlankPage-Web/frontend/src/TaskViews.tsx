import { useText } from './language'
import { useEffect, useRef, useState } from 'react'
import { Action } from './PlatformViews'
import { activeTasks, loadTask, loadTasks, SessionExpired, taskGroup, type Task } from './taskApi'
import type { Navigate } from './screens'

type TaskFeed =
  | { state: 'loading' }
  | { state: 'ready'; tasks: Task[] }
  | { state: 'error'; message: string }

export function useTaskFeed(active: boolean, expired: () => void) {
  const [feed, setFeed] = useState<TaskFeed>({ state: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!active) {
      setFeed({ state: 'loading' })
      return
    }
    const controller = new AbortController()
    let timer: number | undefined

    async function refresh() {
      try {
        const tasks = await loadTasks(controller.signal)
        if (controller.signal.aborted) return
        setFeed({ state: 'ready', tasks })
        timer = window.setTimeout(refresh, 5000)
      } catch (error) {
        if (controller.signal.aborted) return
        if (error instanceof SessionExpired) expired()
        else setFeed({ state: 'error', message: (error as Error).message })
      }
    }
    setFeed({ state: 'loading' })
    void refresh()
    return () => {
      controller.abort()
      window.clearTimeout(timer)
    }
  }, [active, attempt, expired])

  return { feed, refresh: () => setAttempt((value) => value + 1) }
}

export function TaskTracker({ feed, preview, selected, openTask }: {
  feed?: TaskFeed
  preview: boolean
  selected?: string
  openTask: (id: string) => void
}) {
  const t = useText()
  const rows = preview ? [
    { task_id: 'plot', title: t('Plot band gap'), status: 'Running' },
    { task_id: 'data', title: t('Import materials'), status: 'Pending' },
    { task_id: 'plan', title: t('Review training plan'), status: 'Awaiting Approval' },
  ] : feed?.state === 'ready' ? activeTasks(feed.tasks) : []
  const message = !feed ? 'Open Task Panel to sign in.' : feed.state === 'loading' ? 'Loading…' :
    feed.state === 'error' ? feed.message : 'No active task'
  return <section className="task-tracker" aria-label={t('Task Tracker')}>
    <div className="tracker-title">
      <strong>{t('Task Tracker')}</strong>
      {(preview || feed?.state === 'ready') && <span>{rows.length}</span>}
    </div>
    <div className="tracker-body">
      {preview && <small>{t('Sample tasks · Preview only')}</small>}
      {rows.length ? <ul>{rows.map(task => {
        const label = <><strong>{task.title}</strong><span>{t(task.status)}</span></>
        return <li key={task.task_id} data-running={task.status === 'Running'}>
          {preview ? <div>{label}</div> :
            <button type="button" aria-current={selected === task.task_id ? 'page' : undefined}
              onClick={() => openTask(task.task_id)}>{label}</button>}
        </li>
      })}</ul> : <p role="status">{t(message)}</p>}
    </div>
  </section>
}

export function TaskPanel({ feed, refresh, go, openTask }: {
  feed: TaskFeed
  refresh: () => void
  go: Navigate
  openTask: (id: string) => void
}) {
  const t = useText()
  const [filter, setFilter] = useState('all')
  const filterSelect = useRef<HTMLSelectElement>(null)
  const tasks = feed.state === 'ready' ? feed.tasks : []
  const visible = filter === 'all' ? tasks : tasks.filter((task) => taskGroup(task) === filter)
  return (
    <>
      <div className="text-actions">
        <Action onClick={() => go('planning')}>{t("Task Planning")}</Action>
        <Action onClick={() => go('plan-status')}>{t("Plan Status and Controls")}</Action>
        <Action onClick={refresh}>{t("Refresh tasks")}</Action>
      </div>
      <label className="task-filter">{t("Task status")} <select ref={filterSelect} value={filter} onChange={(event) => setFilter(event.target.value)}>
          <option value="all">{t("All")}</option>
          <option value="active">{t("Active")}</option>
          <option value="completed">{t("Completed")}</option>
          <option value="incomplete">{t("Incomplete")}</option>
        </select>
      </label>
      {feed.state === 'loading' && <p role="status">{t("Loading tasks…")}</p>}
      {feed.state === 'error' && <p role="alert">{t(feed.message)}</p>}
      {feed.state === 'ready' && (visible.length ? (
        <div className="task-table-scroll">
          <table className="project-table">
            <caption>{t("Task records")}</caption>
            <thead><tr><th scope="col">{t("Task")}</th><th scope="col">{t("Status")}</th><th scope="col">{t("Project")}</th></tr></thead>
            <tbody>{visible.map((task) => (
              <tr key={task.task_id}>
                <td><Action onClick={() => openTask(task.task_id)}>{task.title}</Action></td>
                <td>{t(task.status)}</td><td>{task.project_id}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      ) : tasks.length ? (
        <>
          <div role="status">
            <h3>{t("No tasks match this filter.")}</h3>
            <p>{t("Try another status or show all tasks.")}</p>
          </div>
          <div className="text-actions">
            <Action onClick={() => {
              setFilter('all')
              filterSelect.current?.focus()
            }}>{t("Show all tasks")}</Action>
          </div>
        </>
      ) : (
        <div role="status">
          <h3>{t("No tasks yet")}</h3>
          <p>{t("Open Task Planning to draft your first engineering task.")}</p>
        </div>
      ))}
    </>
  )
}

export function TaskDetails({ id, back, openPanel, expired }: {
  expired: () => void
  id?: string
  back: () => void
  openPanel: () => void
}) {
  const t = useText()
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<{ task: Task } | { error: string }>()
  useEffect(() => {
    if (!id) return
    const controller = new AbortController()
    setResult(undefined)
    loadTask(id, controller.signal)
      .then((task) => {
        if (!controller.signal.aborted) setResult({ task })
      })
      .catch((error: Error) => {
        if (controller.signal.aborted) return
        if (error instanceof SessionExpired) expired()
        else setResult({ error: error.message })
      })
    return () => controller.abort()
  }, [id, attempt, expired])
  const task = result && 'task' in result ? result.task : undefined
  return (
    <>
      <div className="text-actions">
        <Action onClick={back}>{t("Back")}</Action>
        {id ? <Action onClick={() => setAttempt((value) => value + 1)}>{t("Refresh task")}</Action>
          : <Action onClick={openPanel}>{t("Open Task Panel")}</Action>}
      </div>
      {!id && <p>{t("Choose a task from Task Panel or Task Tracker.")}</p>}
      {id && !result && <p role="status">{t("Loading task…")}</p>}
      {result && 'error' in result && <p role="alert">{t(result.error)}</p>}
      {task && (
        <section>
          <h3>{task.title}</h3>
          <dl className="task-metadata">
            <dt>{t("Task ID")}</dt><dd>{task.task_id}</dd>
            <dt>{t("Status")}</dt><dd>{t(task.status)}</dd>
            <dt>{t("Approval")}</dt><dd>{t(task.approval_status)}</dd>
            <dt>{t("Project")}</dt><dd>{task.project_id}</dd>
            <dt>{t("Module")}</dt><dd>{task.module}</dd>
            <dt>{t("Created")}</dt><dd><time dateTime={task.created_at}>{new Date(task.created_at).toLocaleString()}</time></dd>
            <dt>{t("Updated")}</dt><dd><time dateTime={task.updated_at}>{new Date(task.updated_at).toLocaleString()}</time></dd>
          </dl>
        </section>
      )}
    </>
  )
}
