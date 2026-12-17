import { useLanguage, useText } from './language'
import { useEffect, useRef, useState } from 'react'
import { Action } from './PlatformViews'
import type { Session } from './session'

export type Dataset = { dataset_id: string; project_id: string; name: string; created_at: string }
export type Column = { name: string; dtype: string; missing: number; unique: number }
type Details = Dataset & {
  archive?: 'verified' | 'unverified' | 'none'
  inspection: { rows: number; columns: Column[] }
  preview: Record<string, unknown>[]
}

export function isDataset(value: unknown, project: string): value is Dataset {
  const item = value as Partial<Dataset> | null
  return item?.project_id === project && typeof item.dataset_id === 'string' &&
    /^dataset_[\w-]+$/.test(item.dataset_id) && typeof item.name === 'string' &&
    typeof item.created_at === 'string'
}

export function isDetails(data: unknown, project: string, id: string): data is Details {
  if (!isDataset(data, project) || data.dataset_id !== id) return false
  const { inspection, preview } = data as Partial<Details>
  return !!inspection && Number.isInteger(inspection.rows) && Array.isArray(inspection.columns) &&
    inspection.columns.length > 0 && inspection.columns.every(c => typeof c?.name === 'string' &&
      typeof c.dtype === 'string' && Number.isInteger(c.missing) && Number.isInteger(c.unique)) &&
    Array.isArray(preview) && preview.length <= 100 &&
    preview.every(row => row && typeof row === 'object' && !Array.isArray(row))
}

function Preview({ data }: { data: Details }) {
  const t = useText()
  const [start, setStart] = useState(0)
  const [offset, setOffset] = useState(0)
  const { rows, columns } = data.inspection
  const visible = columns.slice(offset, offset + 8)
  return <section className="dataset-preview" aria-label={t("Dataset inspection")}>
    <h3>{data.name}</h3>
    <p>{rows} {t("rows ·")} {columns.length} {t("columns")}</p>
    {columns.length > 8 && <div className="text-actions">
      <button disabled={!offset} onClick={() => setOffset(offset - 8)}>{t("Previous columns")}</button>
      <button disabled={offset + 8 >= columns.length} onClick={() => setOffset(offset + 8)}>{t("Next columns")}</button>
    </div>}
    <div className="task-table-scroll" tabIndex={0} role="region" aria-label={t("Preview table")}>
      <table className="project-table">
        <caption>{t("Preview · rows")} {start + 1}–{Math.min(start + 10, data.preview.length)} {t("of")} {data.preview.length} {t("sampled")}</caption>
        <thead><tr>{visible.map(c => <th key={c.name} scope="col">{c.name}</th>)}</tr></thead>
        <tbody>{data.preview.slice(start, start + 10).map((row, i) =>
          <tr key={i}>{visible.map(c => {
            const value = Object.hasOwn(row, c.name) ? row[c.name] : null
            return <td key={c.name}>{value == null ? '—' : typeof value === 'object' ? JSON.stringify(value) : String(value)}</td>
          })}</tr>)}</tbody>
      </table>
    </div>
    {data.preview.length > 10 && <div className="text-actions">
      <button disabled={!start} onClick={() => setStart(start - 10)}>{t("Previous rows")}</button>
      <button disabled={start + 10 >= data.preview.length} onClick={() => setStart(start + 10)}>{t("Next rows")}</button>
    </div>}
    <details className="workspace-detail">
      <summary>{t("Column details and quality checks")}</summary>
      <div className="task-table-scroll" tabIndex={0} role="region" aria-label={t("Column statistics")}>
        <table className="project-table">
          <caption>{t("Full dataset statistics for the displayed columns")}</caption>
          <thead><tr><th>{t("Column")}</th><th>{t("Type")}</th><th>{t("Missing")}</th><th>{t("Unique")}</th></tr></thead>
          <tbody>{visible.map(c => <tr key={c.name}><th scope="row">{c.name}</th>
            <td>{c.dtype}</td><td>{c.missing}</td><td>{c.unique}</td></tr>)}</tbody>
        </table>
      </div>
    </details>
  </section>
}

type Props = {
  project: string
  session: Session
  selected: string
  select: (id: string) => void
  files: boolean
  navigate: () => void
  plan: () => void
}

class DatasetError extends Error {}

export function DatasetWorkspace({ project, session, selected, select, files, navigate, plan }: Props) {
  const t = useText()
  const zh = useLanguage() === 'zh'
  const [missing, setMissing] = useState('')
  const [list, setList] = useState<Dataset[]>()
  const [details, setDetails] = useState<Details>()
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [needsRefresh, setNeedsRefresh] = useState(false)
  const [file, setFile] = useState<File>()
  const [important, setImportant] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const request = useRef<AbortController | null>(null)
  const base = '/api/projects/' + encodeURIComponent(project) + '/datasets'
  const active = session.phase === 'active'
  const fileError = file && (!file.size ? 'Choose a non-empty file.' :
    file.size > 50 * 1024 * 1024 ? 'Choose a file up to 50 MiB.' :
    !/\.(csv|tsv|json|xlsx)$/i.test(file.name) ? 'Choose CSV, TSV, JSON or XLSX.' :
    !/[a-z0-9]/i.test(file.name.slice(0, file.name.lastIndexOf('.')))
      ? 'Include an English letter or number in the filename before the extension.' : '')

  async function run(action: 'list' | 'inspect' | 'upload' | 'materials' | 'restore' | 'markdown', id = selected) {
    if (!active || !session.user || (request.current && !request.current.signal.aborted)) return
    const writing = action === 'upload' || action === 'materials'
    if ((writing && needsRefresh) || (action === 'upload' && (!file || fileError))) return
    const controller = new AbortController()
    request.current = controller
    const { signal } = controller
    const options = { cache: 'no-store', credentials: 'same-origin', redirect: 'error' } as const
    let uncertain = false
    setError('')
    setMissing('')
    setNotice('')
    if (!writing && action !== 'markdown') setDetails(undefined)
    setBusy(writing ? 'Importing dataset…' : action === 'list' ? 'Loading datasets…' : 'Inspecting dataset…')
    async function read(url: string, init?: RequestInit): Promise<unknown> {
      const response = await fetch(url, { ...options, ...init,
        signal: AbortSignal.any([signal, AbortSignal.timeout(init ? 60000 : 15000)]) })
      signal.throwIfAborted()
      if (response.status === 401) {
        session.expired()
        controller.abort()
        signal.throwIfAborted()
      }
      if (response.status === 403) throw new DatasetError('Access denied. Check the selected project.')
      if (response.status === 404) throw new DatasetError('Project or dataset unavailable. Refresh datasets or reopen the project.')
      if (response.status === 409) {
        if (url.endsWith('/restore-working')) throw new DatasetError(zh?'未找到可恢复的归档或工作文件已存在。':'No recoverable archive or the working file already exists.')
        setMissing(id)
        throw new DatasetError('The stored file could not be read. Choose another dataset.')
      }
      if (response.status === 413) throw new DatasetError('File too large. Choose a smaller file.')
      if (response.status === 415) throw new DatasetError('Unsupported upload format. Choose a supported file.')
      if (response.status === 503 && url.startsWith(base + '/important?')) {
        throw new DatasetError('Archive unavailable. Important upload not confirmed. Refresh before retrying.')
      }
      if (response.status === 422) {
        const body = await response.json()
        throw new DatasetError(body?.error === 'XLSX import requires openpyxl on the server.'
          ? 'XLSX import is unavailable on this server. Export the sheet as CSV or TSV and try again.'
          : 'Import rejected. Check the filename, format, columns and data rows.')
      }
      if (response.status !== (init && !url.endsWith('/restore-working') ? 201 : 200)) throw new Error()
      if (action==='markdown' && url.endsWith('/markdown')) {
        if (!response.headers.get('content-type')?.startsWith('text/markdown')) throw new Error()
        const link = document.createElement('a')
        link.href=URL.createObjectURL(await response.blob())
        signal.throwIfAborted()
        link.download='dataset.md'
        link.click()
        setTimeout(()=>URL.revokeObjectURL(link.href),10000)
        return
      }
      const value: unknown = await response.json()
      signal.throwIfAborted()
      return value
    }
    try {
      if (action === 'restore' || action === 'markdown') {
        const resource = base + '/' + encodeURIComponent(id)
        if (action === 'restore') await read(resource + '/restore-working', {method:'POST'})
        else { await read(resource + '/markdown'); return }
      } else if (action === 'list') {
        setList(undefined)
        const rows = await read(base)
        if (!Array.isArray(rows) || !rows.every(row => isDataset(row, project))) throw new Error()
        setList(rows)
        setNeedsRefresh(false)
        if (!rows.some(row => row.dataset_id === id)) id = ''
      } else if (writing) {
        const user = await read('/api/session') as { user_id?: string }
        if (user?.user_id !== session.user.user_id) return session.expired()
        signal.throwIfAborted()
        uncertain = true
        const saved = action === 'upload' && file
          ? await read(base + (important ? '/important' : '') + '?filename=' + encodeURIComponent(file.name), {
              method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: file })
          : await read(base + '/import-materials', { method: 'POST' })
        if (!isDataset(saved, project)) throw new Error()
        uncertain = false
        setDetails(undefined)
        id = saved.dataset_id
        setList(old => [saved, ...(old ?? []).filter(row => row.dataset_id !== id)])
        setNotice('Saved ' + saved.name + ' to this project.')
        if (action === 'upload') {
          setFile(undefined)
          setImportant(false)
          if (input.current) input.current.value = ''
        }
      }
      select(id)
      if (!id) return
      setBusy('Inspecting dataset…')
      const data = await read(base + '/' + encodeURIComponent(id))
      if (!isDetails(data, project, id)) throw new Error()
      setDetails(data)
    } catch (reason) {
      if (signal.aborted) return
      if (reason instanceof DatasetError) setError(reason.message)
      else if (uncertain) setNeedsRefresh(true)
      else setError('Could not read the requested data. Refresh datasets to retry.')
    } finally {
      if (!signal.aborted) {
        setBusy('')
        request.current = null
      }
    }
  }

  useEffect(() => {
    if (active) void run('list')
    return () => request.current?.abort()
  }, [active, project])

  return <>
    <div className="control-grid">
      <label>{t("Saved dataset")} <select disabled={!!busy || !list?.length} value={selected} onChange={e => void run('inspect', e.target.value)}>
          <option value="">{t("Choose a dataset")}</option>
          {list?.map(row => <option key={row.dataset_id} value={row.dataset_id}>
            {row.name} · {new Date(row.created_at).toLocaleString()} · {row.dataset_id.slice(-6)}
          </option>)}
        </select>
      </label>
      <button disabled={!!busy} onClick={() => void run('list')}>{t("Refresh datasets")}</button>
    </div>
    <Action onClick={navigate}>{t(files ? 'Back to Dataset' : 'Project datasets')}</Action>
    {busy && <p role="status">{t(busy)}</p>}
    {notice && <p role="status">{t(notice)}</p>}
    {needsRefresh && <p role="alert">{t("Import not confirmed. Refresh datasets before trying again.")}</p>}
    {error && <p role="alert">{t(error)}</p>}
    {missing && <button onClick={()=>void run('restore',missing)}>{zh?'从重要归档恢复缺失文件':'Restore missing file from important archive'}</button>}
    {!busy && !error && list?.length === 0 && <p>{t("No datasets yet. Import a file or use BlankPage materials.")}</p>}
    <details className="workspace-detail" open>
      <summary>{t("Import dataset")}</summary>
      <p>{t("CSV, TSV, JSON or XLSX · up to 50 MiB. Files are sent only when you choose Add uploaded dataset.")}</p>
      <div className="control-grid">
        <label>{t("Choose a local file")}<input ref={input} type="file" accept=".csv,.tsv,.json,.xlsx" disabled={!!busy}
          onChange={e => { setFile(e.target.files?.[0]); setImportant(false) }} /></label>
        <label className="check-field"><input type="checkbox" checked={important}
          disabled={!!busy || !file} aria-describedby="archive-note"
          onChange={event => setImportant(event.target.checked)} />
          {t("Keep this upload as important")}</label>
        <p id="archive-note">{t("Windows only. Keep encrypted copies of the original and initial processed file outside routine cleanup. The working file remains unencrypted. No separate backup or self-service deletion yet.")}</p>
        <button disabled={!!busy || !list || needsRefresh || !file || !!fileError} onClick={() => void run('upload')}>{t("Add uploaded dataset")}</button>
        <button disabled={!!busy || !list || needsRefresh} onClick={() => void run('materials')}>{t("Add BlankPage materials dataset")}</button>
      </div>
      {fileError && <p role="alert">{t(fileError)}</p>}
    </details>
    {details?.archive === 'verified' && <p role="status">{t("Original and initial processed file verified locally. Keep your own backup.")}</p>}
    {details?.archive === 'unverified' && <p role="alert">{t("Important upload marked, but the archive could not be verified.")}</p>}
    {details && <><div className="text-actions">
      <button disabled={!!busy} onClick={plan}>{zh?'清理与建模':'Clean or model dataset'}</button>
      <button disabled={!!busy} onClick={()=>void run('markdown',details.dataset_id)}>{zh?'下载 Markdown':'Download Markdown'}</button>
    </div><Preview key={details.dataset_id} data={details} /></>}
  </>
}
