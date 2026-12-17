import { useText } from './language'
import { useEffect, useRef, useState } from 'react'
import { isDataset, isDetails, type Column, type Dataset } from './DatasetWorkspace'
import type { GraphProps } from './EngineeringViews'
import type { Session } from './session'
import { Action } from './PlatformViews'

type Props = GraphProps & {
  project: string
  session: Session
  selected: string
  select: (id: string) => void
  openDatasets: () => void
}

class GraphError extends Error {}

function GenerationStatus() {
  const t = useText()
  const [slow, setSlow] = useState(false)
  useEffect(() => {
    const timer = window.setTimeout(() => setSlow(true), 5000)
    return () => window.clearTimeout(timer)
  }, [])
  return <p role="status">{t(slow
    ? 'Still generating the graph. Stay on this page to receive the result. No need to submit again.'
    : 'Generating graph…')}</p>
}

async function checkedFetch(path: string, signal: AbortSignal, expired: () => void, body?: string) {
  const response = await fetch(path, {
    credentials: 'same-origin', cache: 'no-store', redirect: 'error',
    signal: AbortSignal.any([signal, AbortSignal.timeout(body ? 60000 : 15000)]),
    ...(body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body }),
  })
  signal.throwIfAborted()
  if (response.status === 401) {
    expired()
    throw new GraphError('Your session ended.')
  }
  if (response.status === 403) throw new GraphError('Access denied. Check the current project.')
  if (response.status === 404) throw new GraphError('This project resource is unavailable. Check your selection.')
  if (response.status === 409) throw new GraphError('The dataset file is unavailable. Choose another dataset.')
  if (response.status === 422) throw new GraphError('Unable to plot these columns. Check the axes and the number of complete rows.')
  if (response.status !== (body ? 201 : 200)) throw new Error()
  return response
}

async function png(path: string, signal: AbortSignal, expired: () => void) {
  const response = await checkedFetch(path, signal, expired)
  const blob = await response.blob()
  const bytes = new Uint8Array(await blob.slice(0, 8).arrayBuffer())
  if (blob.type !== 'image/png' || bytes.join() !== '137,80,78,71,13,10,26,10')
    throw new GraphError('The server did not return a valid PNG.')
  signal.throwIfAborted()
  return blob
}

function SavedGraph({ path, label, expired, warning, generating }: {
  path: string; label: string; expired: () => void; warning: string; generating: boolean
}) {
  const t = useText()
  const [attempt, setAttempt] = useState(0)
  const [url, setUrl] = useState('')
  const [error, setError] = useState('')
  const [downloading, setDownloading] = useState(false)
  const download = useRef<AbortController | null>(null)
  useEffect(() => {
    const controller = new AbortController()
    let objectUrl = ''
    setError('')
    setUrl('')
    void png(path, controller.signal, expired).then(blob => {
      if (controller.signal.aborted) return
      objectUrl = URL.createObjectURL(blob)
      setUrl(objectUrl)
    }).catch(() => {
      if (!controller.signal.aborted) setError('Graph saved. The PNG preview could not be loaded.')
    })
    return () => {
      controller.abort()
      download.current?.abort()
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [path, attempt, expired])

  async function save() {
    const controller = new AbortController()
    download.current = controller
    setDownloading(true)
    setError('')
    try {
      // Recheck access at download time, even if the preview was already loaded.
      const blob = await png(path, controller.signal, expired)
      if (controller.signal.aborted) return
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = path.split('/').at(-1) + '.png'
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(link.href), 1000)
    } catch {
      if (!controller.signal.aborted) setError('Download failed. Retry without generating another graph.')
    } finally {
      if (!controller.signal.aborted) setDownloading(false)
    }
  }
  return <section className="saved-graph" aria-label={t("Last saved graph")}>
    <h3>{t("Last saved graph")}</h3>
    <p>{label}</p>
    <p className="tool-description">{t("Keep a downloaded copy of important graphs.")}</p>
    {error && <p role="alert">{t(error)}</p>}
    {url ? <>
      <img src={url} alt={label} onError={() => { setUrl(''); setError('PNG preview unavailable.') }} />
      <p role="status" id="graph-origin">{t(generating ? 'Waiting for the new graph.' : warning)} {label}</p>
      <button disabled={downloading || generating} aria-describedby="graph-origin" onClick={save}>
        {t(downloading ? 'Downloading…' : warning ? 'Download previous PNG' : 'Download PNG')}
      </button>
    </> : error ? <button onClick={() => setAttempt(n => n + 1)}>{t("Retry PNG preview")}</button>
      : <p role="status">{t("Loading PNG…")}</p>}
  </section>
}

export function GraphWorkspace({ project, session, selected, select, settings, onChange, openDatasets }: Props) {
  const t = useText()
  const base = '/api/projects/' + encodeURIComponent(project)
  const [datasets, setDatasets] = useState<Dataset[]>([])
  const [columns, setColumns] = useState<Column[]>([])
  const [busy, setBusy] = useState('Loading datasets…')
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const write = useRef<AbortController | null>(null)
  const { expired } = session
  const { chartType, saved, lastFailure } = settings
  const [history, setHistory] = useState<{id:string;created:number}[]>()
  const [opened, open] = useState('')
  async function listGraphs() {
    setError('')
    try {
      const rows = await (await checkedFetch(base+'/graphs', new AbortController().signal, expired)).json()
      if (!Array.isArray(rows) || rows.some(r=>!/^graph_[a-f0-9]{24}$/.test(r.id))) throw Error()
      setHistory(rows)
    } catch { setError('Could not load saved graphs.') }
  }
  const generating = busy === 'generating'
  function sourceLabel(name: string, id: string) {
    const suffix = id.slice(-6)
    const collision = datasets.some(d => d.dataset_id !== id && d.dataset_id.endsWith(suffix)) ||
      (saved && saved.dataset !== id && saved.dataset.endsWith(suffix))
    return name + ' · ' + (collision ? id : suffix)
  }
  const { x, y } = settings.axes?.dataset === selected ? settings.axes : { x: '', y: '' }
  const numeric = columns.filter(c => /^(u?int|float)\d*$/i.test(c.dtype))
  const valid = x !== y && columns.some(c => c.name === x) && numeric.some(c => c.name === y)
  const warning = lastFailure ? 'No new graph confirmed. Previous result:' :
    saved && (saved.dataset !== selected || saved.x !== x || saved.y !== y || saved.kind !== chartType)
      ? 'Settings changed. Previous result:' : !valid ? 'Selection not verified. Previous result:' : ''

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    setColumns([])
    setError('')
    setBusy('Loading datasets…')
    async function load() {
      const rows: unknown = await (await checkedFetch(base + '/datasets', signal, expired)).json()
      signal.throwIfAborted()
      if (!Array.isArray(rows) || !rows.every(row => isDataset(row, project))) throw new Error()
      setDatasets(rows)
      if (!selected) return
      if (!rows.some(row => row.dataset_id === selected)) {
        select('')
        return
      }
      const data: unknown = await (await checkedFetch(base + '/datasets/' + encodeURIComponent(selected), signal, expired)).json()
      signal.throwIfAborted()
      if (!isDetails(data, project, selected)) throw new Error()
      setColumns(data.inspection.columns)
    }
    void load().catch(reason => {
      if (!signal.aborted) setError(reason instanceof GraphError ? reason.message : 'Could not load dataset information.')
    }).finally(() => { if (!signal.aborted) setBusy('') })
    return () => {
      controller.abort()
      write.current?.abort()
    }
  }, [base, project, selected, select, expired, attempt])

  async function generate() {
    open('')
    setHistory(undefined)
    const dataset = datasets.find(row => row.dataset_id === selected)
    if (!dataset || !valid || busy || write.current) return
    const snapshot = { project, dataset: selected, name: dataset.name, x, y, kind: chartType }
    const unknown = 'Save not confirmed. Generating again may create another graph.'
    const controller = new AbortController()
    write.current = controller
    const { signal } = controller
    setBusy('generating')
    setError('')
    let sent = false
    try {
      const user = await (await checkedFetch('/api/session', signal, expired)).json()
      signal.throwIfAborted()
      if (user?.user_id !== session.user?.user_id) return expired()
      sent = true
      // Keep an interrupted POST distinguishable from a confirmed save across navigation.
      onChange({ ...settings, lastFailure: unknown })
      const result = await (await checkedFetch(base + '/graphs', signal, expired,
        JSON.stringify({ dataset_id: selected, x, y, kind: chartType }))).json()
      signal.throwIfAborted()
      if (!/^graph_[a-f0-9]{24}$/.test(result.graph_id) ||
          result.download_url !== base + '/graphs/' + result.graph_id) throw new Error()
      onChange({ ...settings, lastFailure: undefined, saved: { ...snapshot, id: result.graph_id } })
    } catch (reason) {
      if (!signal.aborted) onChange({ ...settings, lastFailure: reason instanceof GraphError ? reason.message :
        sent ? unknown : 'Could not verify your session. Try again.' })
    } finally {
      if (!signal.aborted) { write.current = null; setBusy('') }
    }
  }

  return <>
    <div className="control-grid">
      <label>{t("Source data")}<select value={selected} disabled={!!busy || !datasets.length} onChange={e => select(e.target.value)}>
        <option value="">{t("Choose a saved dataset")}</option>
        {datasets.map(d => <option key={d.dataset_id} value={d.dataset_id}>{sourceLabel(d.name, d.dataset_id)}</option>)}
      </select></label>
      <Action onClick={openDatasets}>{t("Open Dataset")}</Action>
    </div>
    <button disabled={!!busy} onClick={listGraphs}>{t("Load saved graphs")}</button>
    {history && (history.length ? <label>{t("Saved graphs")}<select value={opened} onChange={e=>open(e.target.value)}>
      <option value="">—</option>{history.map(g=><option key={g.id} value={g.id}>{new Date(g.created*1000).toLocaleString()} · {g.id.slice(-8)}</option>)}
    </select></label> : <p>{t("No saved graphs.")}</p>)}
    {!busy && !error && !datasets.length && <p>{t("Import a dataset to create your first graph.")}</p>}
    <details className="workspace-detail" open>
      <summary>{t("Chart settings")}</summary>
      <div className="control-grid">
        <label>{t("X axis")}<select disabled={!!busy || !columns.length} value={x} onChange={e =>
          onChange({ ...settings, axes: { dataset: selected, x: e.target.value, y: e.target.value === y ? '' : y } })}>
          <option value="">{t("Choose a column")}</option>
          {columns.map(c => <option key={c.name}>{c.name}</option>)}
        </select></label>
        <label>{t("Y axis")}<select disabled={!!busy || !numeric.length} value={y} onChange={e =>
          onChange({ ...settings, axes: { dataset: selected, x, y: e.target.value } })}>
          <option value="">{t("Choose a numeric column")}</option>
          {numeric.map(c => <option key={c.name} disabled={c.name === x}>{c.name}</option>)}
        </select></label>
        <label>{t("Chart type")}<select disabled={!!busy} value={chartType} onChange={e => onChange({ ...settings, chartType: e.target.value })}>
          <option value="Scatter">{t("Scatter")}</option><option value="Line">{t("Line")}</option><option value="Bar">{t("Bar")}</option>
        </select></label>
        <button disabled={!!busy || !valid} onClick={generate}>{t("Generate and save graph")}</button>
      </div>
      <p className="tool-description">{t("Choose different columns. The graph uses up to 10,000 complete rows sorted by X. Larger sets must be reduced first.")}</p>
      {!!columns.length && (!numeric.length || columns.length < 2) && <p>{t("Choose a dataset with two columns including a numeric Y axis.")}</p>}
    </details>
    {generating ? <GenerationStatus /> : busy && <p role="status">{t(busy)}</p>}
    {error && <><p role="alert">{t(error)}</p><Action onClick={() => setAttempt(n => n + 1)}>{t("Reload dataset information")}</Action></>}
    {!generating && lastFailure && <p role="alert">{t(lastFailure)}</p>}
    {opened ? <SavedGraph key={opened} path={base+'/graphs/'+opened} label={opened}
      expired={expired} warning="" generating={generating}/> :
      saved?.project === project && <SavedGraph key={saved.id} path={base + '/graphs/' + saved.id}
      label={sourceLabel(saved.name, saved.dataset) + ' · ' + t(saved.kind) + ' · X: ' + saved.x + ' · Y: ' + saved.y}
      expired={expired} warning={warning} generating={generating} />}
  </>
}
