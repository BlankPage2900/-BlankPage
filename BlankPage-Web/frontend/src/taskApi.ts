export type Task = {
  task_id: string
  project_id: string
  module: string
  title: string
  status: string
  approval_status: string
  created_at: string
  updated_at: string
}

const fields = ['task_id', 'project_id', 'module', 'title', 'status', 'approval_status', 'created_at', 'updated_at'] as const

function isTask(value: unknown): value is Task {
  return typeof value === 'object' && value !== null &&
    fields.every((field) => typeof (value as Record<string, unknown>)[field] === 'string')
}

export class SessionExpired extends Error {}

async function readTasks(path: string, signal: AbortSignal): Promise<unknown> {
  let result: Response
  try {
    result = await fetch(path, { cache: 'no-store', signal: AbortSignal.any([signal, AbortSignal.timeout(8000)]) })
  } catch {
    throw new Error('Could not reach the task service. Try again.')
  }
  if (result.status === 401) throw new SessionExpired()
  if (result.status === 403) throw new Error('You do not have access to these tasks.')
  if (result.status === 404 && path !== '/api/tasks') throw new Error('Task not found.')
  if (!result.ok) throw new Error('The task service is unavailable. Try again.')
  try {
    return await result.json()
  } catch {
    throw new Error('The task service returned an unreadable response.')
  }
}

export async function loadTasks(signal: AbortSignal): Promise<Task[]> {
  const data = await readTasks('/api/tasks', signal)
  if (!Array.isArray(data) || !data.every(isTask)) throw new Error('The task service returned an invalid list.')
  return data
}

export async function loadTask(id: string, signal: AbortSignal): Promise<Task> {
  const data = await readTasks(`/api/tasks/${encodeURIComponent(id)}`, signal)
  if (!isTask(data) || data.task_id !== id) throw new Error('The task service returned an invalid record.')
  return data
}

export function taskGroup(task: Task) {
  if (task.status === 'Completed') return 'completed'
  if (['Running', 'Pending', 'Awaiting Approval', 'Awaiting System Owner Approval'].includes(task.status)) return 'active'
  return 'incomplete'
}

export function activeTasks(tasks: Task[]) {
  return tasks.filter(task => taskGroup(task) === 'active')
    .sort((a, b) => Number(b.status === 'Running') - Number(a.status === 'Running'))
}
