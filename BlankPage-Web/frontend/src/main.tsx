import { useText, LanguageProvider, LanguageSwitch } from './language'
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { createRoot } from 'react-dom/client'
import { PlatformScreen } from './PlatformScreen'
import { Bookmark, integrated } from './ReleaseViews'
import { PolicyReader } from './PolicyReader'
import type { Project } from './ProjectViews'
import type { GraphSettings } from './EngineeringViews'
import { AccountEntry } from './PlatformViews'
import { getBandgap, getMaterials, type Bandgap, type Material } from './analyzerApi'
import { chapters, screens, type Screen } from './screens'
import { destinationFor, locationHash, navigateFrom, readNavigation, returnOffset, type Destination, type NavigationEntry } from './navigation'
import { TaskDetails, TaskPanel, TaskTracker, useTaskFeed } from './TaskViews'
import { SessionPrompt, useSession, type Session } from './session'
import './styles.css'

// Touch browsers can defer :active until release. Keep scrolling and clicks native.
function touchFeedback(event: React.PointerEvent<HTMLDivElement>) {
  if (event.pointerType !== 'touch' || !event.isPrimary || !(event.target instanceof Element)) return
  const button = event.target.closest('button')
  if (!button?.matches('.masthead .platform-nav button, main button:not(.project-tools button)')) return
  button.toggleAttribute('data-touch-pressed', event.type === 'pointerdown' && button.matches(':enabled'))
}

function BandGapAnalyzer({ active }: { active: boolean }) {
  const t = useText()
  const [materials, setMaterials] = useState<Material[]>([])
  const [formula, setFormula] = useState('')
  const [valley, setValley] = useState('')
  const [temperature, setTemperature] = useState('300')
  const [result, setResult] = useState<Bandgap>()
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadAttempt, setLoadAttempt] = useState(0)
  const valleys = materials.find((material) => material.formula === formula)?.valleys ?? []
  const outdated = result && (result.formula !== formula || result.valley !== valley ||
    !temperature.trim() || Number(temperature) !== result.temperature)

  useEffect(() => {
    if (!active || materials.length) return
    const controller = new AbortController()
    setLoading(true)
    setError('')
    getMaterials(controller.signal)
      .then((options) => {
        if (controller.signal.aborted) return
        setMaterials(options)
        const initial = options.find((material) => material.formula === 'GaAs') ?? options[0]
        setFormula(initial.formula)
        setValley(initial.valleys[0])
      })
      .catch((failure: Error) => {
        if (!controller.signal.aborted) setError(failure.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [active, loadAttempt, materials.length])

  async function calculate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true)
    setError('')
    setResult(undefined)
    try {
      setResult(await getBandgap({ formula, valley, temperature }))
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'The calculation failed.')
    } finally {
      setPending(false)
    }
  }

  return (
    <section className="analyzer" aria-labelledby="analyzer-title">
      <h2 id="analyzer-title">{t("Band Gap Analyzer")}</h2>
      <p className="tool-description">{t("Estimate a semiconductor’s band gap at a given temperature using the Varshni equation.")}</p>
      <div className="analysis-layout">
        <form className="analysis-inputs" onSubmit={calculate}>
          <h3>{t("Inputs")}</h3>
          <fieldset disabled={loading || pending || !materials.length}>
            <label>
              {t("Material")} <select value={formula} onChange={(event) => {
                const selected = materials.find((material) => material.formula === event.target.value)
                if (selected) {
                  setFormula(selected.formula)
                  setValley(selected.valleys[0])
                }
              }}>
                {materials.map((material) => <option key={material.formula}>{material.formula}</option>)}
              </select>
            </label>
            <label>
              {t("Valley")} <select value={valley} onChange={(event) => setValley(event.target.value)}>
                {valleys.map((option) => <option key={option}>{option}</option>)}
              </select>
            </label>
            <label>
              {t("Temperature (K)")} <input type="number" required min="0" step="any" value={temperature}
                onChange={(event) => setTemperature(event.target.value)} />
            </label>
            <button type="submit">{t(pending ? 'Calculating…' : 'Calculate')}</button>
          </fieldset>
          {loading && <p role="status">{t("Loading materials…")}</p>}
          {error && <p role="alert">{t(error)}</p>}
          {!loading && !materials.length && (
            <button className="compact-button" type="button"
              onClick={() => setLoadAttempt((attempt) => attempt + 1)}>{t("Retry loading materials")}</button>
          )}
        </form>
        <section className="analysis-result" aria-labelledby="result-title">
          <h3 id="result-title">{t(outdated ? 'Previous result' : 'Result')}</h3>
          <output aria-live={loading || !materials.length || error ? 'off' : 'polite'}>
            {outdated && <strong>{t("Inputs changed. Calculate again to update the result.")}</strong>}
            {result ? (
              <>
                <strong>{result.bandgapEv.toFixed(4)} eV</strong>
                <span>{result.formula} · {result.valley} {t("valley ·")} {result.temperature} K</span>
              </>
            ) : (
              <span>{t(loading ? 'Waiting for available materials…'
                : !materials.length ? 'Materials are required before calculation.'
                : pending ? 'Calculating…'
                : error ? 'No result is available. Review the error and try again.'
                : 'Run the analysis to see the estimated band gap.')}</span>
            )}
          </output>
        </section>
      </div>
    </section>
  )
}


const groups = {
  miru: [['miru-chat', 'Miru Chat'], ['workspace', 'Projects'], ['dataset', 'Dataset'], ['models', 'Models'], ['prediction', 'Prediction'], ['graphs', 'Graphs']],
  tools: [['task-panel', 'Task Panel'], ['magazine', 'Fun Fact Magazine'], ['miru-intro', 'Creator Mode']],
  preferences: [['settings', 'Settings'], ['account', 'Account']],
} as const

const parentDestination: Partial<Record<Screen, Screen>> = {
  'task-details': 'task-panel',
  'create-project': 'workspace',
  'workspace-history': 'workspace',
  'project-files': 'dataset',
  'training-review': 'models',
  'bandgap-model': 'models',
  analyzer: 'prediction',
  planning: 'task-panel',
  'plan-review': 'task-panel',
  'plan-status': 'task-panel',
  administration: 'settings',
}

function EntrySettings() {
  const dialog = useRef<HTMLDialogElement>(null)
  const t = useText()
  return <>
    <button type="button" className="entry-settings" aria-label={t("Settings")} title={t("Settings")}
      onClick={() => dialog.current?.showModal()}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="3"/>
        {[0, 45, 90, 135].map(angle => <path key={angle} transform={`rotate(${angle} 12 12)`} d="M12 1v4m0 14v4" strokeWidth="3"/>)}
      </svg>
    </button>
    <dialog className="mode-dialog" ref={dialog} aria-label={t("Settings")}>
      <h2>{t("Settings")}</h2>
      <LanguageSwitch />
      <button type="button" onClick={() => dialog.current?.close()}>{t("Close")}</button>
    </dialog>
  </>
}

function App() {
  const t = useText()
  const preview = import.meta.env.MODE === 'review' && new URLSearchParams(window.location.search).get('preview') === '1'
  const session = useSession(preview)
  if (session.phase === 'checking' && !session.user)
    return <main className="platform-content" role="status">{t("Checking session…")}</main>
  if (session.phase === 'locked' || session.phase === 'signing-out') {
    return <main className="platform-content">
      <h1>{t("Sign out")}</h1>
      {session.phase === 'locked' ? <>
        <p role="alert">{t("Private data is hidden. Server sign-out is not confirmed.")}</p>
        <p>{t("Retrying will sign out the current account in this browser.")}</p>
        <button type="button" onClick={session.logout}>{t("Retry sign out")}</button>
      </> : <p role="status">{t("Signing out…")}</p>}
    </main>
  }
  // Remount on identity boundaries so no drafts, file selections or task state survive.
  const checking = session.phase === 'checking' && !!session.user
  const unavailable = session.phase === 'failed' && !!session.user
  return <>
    {checking && <p role="status">{t("Checking session…")}</p>}
    {unavailable && <main className="platform-content">
      <p role="alert">{t("Session check failed. Your workspace is hidden until your identity is confirmed.")}</p>
      <div className="text-actions">
        <button type="button" onClick={session.retry}>{t("Retry session check")}</button>
        <button type="button" onClick={session.logout}>{t("Sign out")}</button>
      </div>
    </main>}
    <div hidden={checking || unavailable}>
      <Workspace key={session.user?.user_id ?? 'guest'} session={session} />
    </div>
  </>
}

function Workspace({ session }: { session: Session }) {
  const t = useText()
  const { preview } = session
  const signedIn = !!session.user && !preview
  const [entry, setEntry] = useState(() => readNavigation(signedIn))
  const { screen, creator, taskId } = entry.destination
  const authenticated = session.phase === 'active'
  const tasks = useTaskFeed(creator && authenticated, session.expired)
  const [playing, setPlaying] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(() =>
    preview && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const playbackButton = useRef<HTMLButtonElement>(null)
  const isCourse = screen.startsWith('course-')
  const [frank, setFrank] = useState<Screen>(isCourse ? screen : 'conversation')
  const [lastCourse, setLastCourse] = useState<Screen>(isCourse ? screen : 'course-prologue')
  const [learningOpen, setLearningOpen] = useState(isCourse)
  const [compact, setCompact] = useState(false)
  const [navigationOpen, setNavigationOpen] = useState(false)
  // Drafts stay in this tab's React tree, never in navigation history or storage.
  const [drafts, setDrafts] = useState<Partial<Record<Screen, string>>>({})
  const [turns, setTurns] = useState<Partial<Record<Screen,string[]>>>({})
  const [projectDraft, setProjectDraft] = useState({ name: '', description: '' })
  const [currentProject, setCurrentProject] = useState<Project>()
  const [datasetId, setDatasetId] = useState('')
  const [graphSettings, setGraphSettings] = useState<GraphSettings>({ source: 'Dataset', chartType: 'Scatter' })
  function selectProject(project?: Project) {
    if (project?.project_id !== currentProject?.project_id) {
      setDatasetId('')
      setGraphSettings({ source: 'Dataset', chartType: 'Scatter' })
    }
    setCurrentProject(project)
  }
  const composer = {
    turns: turns[screen] ?? [],
    remember: (entry:string) => setTurns(old=>({...old,[screen]:entry ? [...(old[screen]??[]),entry].slice(-20) : []})),
    draft: drafts[screen] ?? '',
    setDraft: (value: string) => setDrafts(previous => ({ ...previous, [screen]: value })),
  }
  const previousEntry = useRef(entry)
  const opener = useRef('')
  const focusAfterNavigation = useRef(false)
  const content = useRef<HTMLElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const overlay = screen === 'creator-confirm' || screen === 'terms'
  useLayoutEffect(() => {
    const previous = previousEntry.current
    previousEntry.current = entry
    const focus = focusAfterNavigation.current
    focusAfterNavigation.current = false
    const node = dialog.current
    if (node && !preview) {
      node.showModal()
      return () => node.close()
    }
    if (!focus) return
    // The initiating view may have unmounted. Resolve its trigger after commit.
    const source = previous.destination.screen
    const returning = previous.trail.at(-1)?.screen === screen
    const dismissed = returning && (source === 'terms' || source === 'creator-confirm')
    const target = dismissed ? document.getElementById(opener.current) : null
    const focusTarget = target ?? content.current
    focusTarget?.focus()
  }, [entry, preview, screen])
  const frameIndex = screens.findIndex(([id]) => id === screen)
  const [, title] = screens[frameIndex]
  const projectTool = parentDestination[screen] ?? screen
  const projectLinks = groups.miru.filter(([id]) => ['dataset', 'models', 'prediction', 'graphs'].includes(id))
  const entryPage = screens[frameIndex][2] === 'Entry'
  const preferences = ['settings', 'account', 'administration', 'api-management', 'mode'].includes(screen)
  const isConversation = screen === 'conversation' || screen === 'miru-chat' || screen.startsWith('course-')
  const mode = creator ? 'Creator Mode' : frank === 'conversation' ? 'Conversation Mode' : 'Learning Mode'

  function show(nextEntry: NavigationEntry, focus: boolean) {
    const next = nextEntry.destination.screen
    if (next === 'conversation' || next.startsWith('course-')) setFrank(next)
    if (next.startsWith('course-')) {
      setLastCourse(next)
      setLearningOpen(true)
    }
    focusAfterNavigation.current = focus
    setEntry(nextEntry)
    setNavigationOpen(false)
    content.current?.scrollTo(0, 0)
  }

  function go(next: Screen, nextTaskId?: string) {
    const destination = destinationFor(next, creator, nextTaskId)
    if (next === screen && destination.taskId === taskId) return
    setPlaying(false)
    if (next === 'creator-confirm' || next === 'terms') {
      opener.current = document.activeElement?.id || (next === 'terms' ? 'open-terms' :
        screen === 'mode' || screen === 'settings' ? 'open-creator-dialog' : 'header-creator-dialog')
    }
    // Confirmation is transient. Replace it in browser history and the app trail.
    const confirmed = screen === 'creator-confirm' && next === 'miru-chat'
    const nextEntry = confirmed ? { ...entry, destination } : navigateFrom(entry, destination)
    if (confirmed) window.history.replaceState(nextEntry, '', locationHash(destination))
    else window.history.pushState(nextEntry, '', locationHash(destination))
    show(nextEntry, true)
    if (next === 'sign-in' && session.phase === 'failed') void session.retry()
  }

  function returnTo(destination: Destination) {
    setPlaying(false)
    const offset = returnOffset(entry, destination)
    if (offset) {
      window.history.go(offset)
    } else {
      const nextEntry = { ...entry, destination }
      window.history.replaceState(nextEntry, '', locationHash(destination))
      show(nextEntry, true)
    }
  }

  const modeHome = destinationFor(creator ? 'miru-intro' : frank, creator)

  function back() {
    const fallback = screen === 'terms' ? destinationFor('register', creator) :
      (screen === 'sign-in' || screen === 'register') ? destinationFor('welcome', false) :
      screen === 'task-details' ? destinationFor('task-panel', creator) : modeHome
    returnTo(entry.trail.at(-1) ?? fallback)
  }

  function showFrame(index: number) {
    const [next] = screens[(index + screens.length) % screens.length]
    const nextEntry = { ...navigateFrom(entry, destinationFor(next, creator)), trail: [] }
    window.history.replaceState(nextEntry, '', locationHash(nextEntry.destination))
    show(nextEntry, false)
  }

  useEffect(() => {
    if (!preview) return
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    function updateMotion() {
      setReducedMotion(motion.matches)
      if (motion.matches) setPlaying(false)
    }
    function pauseWhenHidden() {
      if (document.hidden) setPlaying(false)
    }
    updateMotion()
    motion.addEventListener('change', updateMotion)
    document.addEventListener('visibilitychange', pauseWhenHidden)
    return () => {
      motion.removeEventListener('change', updateMotion)
      document.removeEventListener('visibilitychange', pauseWhenHidden)
    }
  }, [preview])

  useEffect(() => {
    window.history.replaceState(readNavigation(signedIn), '')
    function onPopState() {
      setPlaying(false)
      show(readNavigation(signedIn), true)
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [signedIn])

  useEffect(() => {
    if (!preview) return
    function onArrow(event: KeyboardEvent) {
      if ((event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') ||
          event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
          (event.target instanceof Element &&
            event.target.closest('input, select, textarea, [contenteditable]'))) return
      event.preventDefault()
      setPlaying(false)
      showFrame(frameIndex + (event.key === 'ArrowRight' ? 1 : -1))
    }
    window.addEventListener('keydown', onArrow)
    const timer = playing && !reducedMotion ? window.setTimeout(() => showFrame(frameIndex + 1), 5000) : undefined
    return () => {
      window.removeEventListener('keydown', onArrow)
      window.clearTimeout(timer)
    }
  }, [preview, playing, reducedMotion, frameIndex, entry])

  function step(offset: number) {
    setPlaying(false)
    showFrame(frameIndex + offset)
  }

  const sidebarLabel = t(compact ? 'Expand sidebar' : 'Collapse sidebar')

  if (!entryPage && !signedIn && !preview) {
    return <main className="platform-content">
      <SessionPrompt session={session} signIn={() => go('sign-in')} />
      <button type="button" onClick={() => go('welcome')}>{t("Welcome")}</button>
    </main>
  }

  function nav(items: readonly (readonly [Screen, string])[], label: string) {
    return (
      <nav className="platform-nav" aria-label={t(label)}>
        {items.map(([id, name]) => {
          return <button type="button" key={id}
            aria-current={id === screen ? 'page' : id === parentDestination[screen] ? 'location' : undefined}
            aria-label={t(name)} onClick={() => go(id)}>
            {t(name)}
          </button>
        })}
      </nav>
    )
  }

  return (
    <div className="page" onFocusCapture={() => {
      if (playing && document.activeElement !== playbackButton.current) setPlaying(false)
    }}>
      <a className="skip-link" href="#main-content" onClick={event => {
        // The URL fragment belongs to the screen router.
        event.preventDefault()
        setNavigationOpen(false)
        content.current?.focus()
      }}>{t("Skip to main content")}</a>
      {preview && (
        <aside className="preview-bar" aria-label={t("Product tour")}>
          <div>
            <strong aria-live={playing ? 'off' : 'polite'}>{frameIndex + 1} / {screens.length} · {t(title)}</strong>
            <p id="preview-instructions">{t(reducedMotion
              ? 'Reduced motion is on. Use Previous or Next.'
              : 'Use the arrow keys, choose a screen, or play the tour.')}</p>
          </div>
          <label onPointerEnter={() => setPlaying(false)}><span>{t("Jump to screen")}</span>
            <select value={screen} onChange={(event) => {
              setPlaying(false)
              showFrame(screens.findIndex(([id]) => id === event.target.value))
            }}>
              {[...new Set(screens.map(([, , section]) => section))].map((section) => (
                <optgroup key={section} label={t(section)}>
                  {screens.filter(([, , groupName]) => groupName === section)
                    .map(([id, name]) => <option key={id} value={id}>{t(name)}</option>)}
                </optgroup>
              ))}
            </select>
          </label>
          <div className="text-actions">
            <button type="button" onClick={() => step(-1)}>{t("Previous")}</button>
            <button type="button" onClick={() => step(1)}>{t("Next")}</button>
            <button ref={playbackButton} type="button" disabled={reducedMotion}
              aria-describedby="preview-instructions"
              title={reducedMotion ? t('Playback disabled for reduced motion') : undefined}
              onClick={() => setPlaying(!playing)}>{t(playing ? 'Pause' : 'Play')}</button>
            <a className="text-button" href="./">{t("Exit tour")}</a>
          </div>
        </aside>
      )}
      <div className={`app-shell${compact ? ' compact' : ''}${entryPage ? ' entry-page' : ''}`}
        onPointerEnter={() => setPlaying(false)}
        onPointerDown={preview ? undefined : touchFeedback}
        onPointerUp={preview ? undefined : touchFeedback}
        onPointerCancel={preview ? undefined : touchFeedback}
        onLostPointerCapture={preview ? undefined : touchFeedback}
        data-screen={screen} data-agent={creator ? 'miru' : 'frank'}>
        {screen === 'welcome' && <EntrySettings />}
        {screen !== 'welcome' && (
          <header className="masthead">
            {!entryPage && <button type="button" className="sidebar-toggle" aria-expanded={!compact}
              aria-label={sidebarLabel} title={sidebarLabel} aria-controls="sidebar-destinations"
              onClick={() => setCompact(value => !value)}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="2.5" y="3.5" width="19" height="17" rx="3"/>
                <path d="M9 4v16"/>
                <path d={compact ? 'M14 9l3 3-3 3' : 'M17 9l-3 3 3 3'}/>
              </svg>
            </button>}
            <h1><button className="brand-home" type="button" onClick={() => go('welcome')}><span lang="zh">空白</span> Blank Page</button></h1>
            {entryPage && !overlay && <EntrySettings />}
            {!entryPage && <>
              <button className="navigation-toggle text-button" type="button" aria-label={t("Navigation")}
                aria-expanded={navigationOpen} aria-controls="sidebar-destinations"
                onClick={() => setNavigationOpen(!navigationOpen)}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d={navigationOpen ? 'M5 5l14 14M19 5 5 19' : 'M3 5h18M3 12h18M3 19h18'} />
                </svg>
              </button>
              <span className="workspace-name">{t(creator ? 'Miru' : 'Frank')} / {t(mode)}</span>
              <nav className="platform-nav" aria-label={t("Global controls")}>
                {!preferences && <button id="header-creator-dialog" className="header-action" type="button"
                  title={t(creator ? 'Back to Learning Mode' : 'Open Creator Mode')} onClick={() => go(creator ? lastCourse : 'creator-confirm')}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                    <path d="M3 8h17l-5-5M21 16H4l5 5" strokeLinejoin="round" strokeLinecap="round"/>
                  </svg>
                  <span>{t(creator ? 'Back to Learning Mode' : 'Open Creator Mode')}</span>
                </button>}
                <button type="button" aria-label={t("Settings")} title={t("Settings")} onClick={() => go('settings')}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                    <circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="3"/>
                    {[0, 45, 90, 135].map(angle => <path key={angle} transform={`rotate(${angle} 12 12)`} d="M12 1v4m0 14v4" strokeWidth="3"/>)}
                  </svg>
                </button>
                <button type="button" className="header-action" title={t("Account")} onClick={() => go('account')}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                    <circle cx="12" cy="7" r="4"/><path d="M4 21a8 8 0 0 1 16 0" />
                  </svg>
                  <span>{t("Account")}</span>
                </button>
              </nav>
            </>}
          </header>
        )}
        {!entryPage && (
          <aside className="app-sidebar" aria-label={t("Platform navigation")}>
            <div id="sidebar-destinations" className={navigationOpen ? 'sidebar-destinations is-open' : 'sidebar-destinations'}>
              {preferences ? nav(groups.preferences, 'Preferences') : creator ? (
                <>
                  {nav(groups.miru, 'Miru navigation')}
                  {nav(groups.tools, 'Creator tools')}
                  <TaskTracker feed={authenticated ? tasks.feed : undefined} preview={preview}
                    selected={taskId} openTask={(id) => go('task-details', id)} />
                </>
              ) : (
                <nav className="platform-nav" aria-label={t("Frank navigation")}>
                  <button type="button" aria-current={screen === 'conversation' ? 'page' : undefined}
                    onClick={() => go('conversation')}>{t("Conversation Mode")}</button>
                  <details className="learning-folder" open={learningOpen}
                    onToggle={(event) => setLearningOpen(event.currentTarget.open)}>
                    <summary className={isCourse ? 'current-folder' : undefined}>{t("Learning Mode")}</summary>
                    {chapters.map(([id, [name]]) => (
                      <button className="nested-tool" type="button" key={id}
                        aria-current={screen === `course-${id}` ? 'page' : undefined}
                        onClick={() => go(`course-${id}`)}>{t(name)}</button>
                    ))}
                  </details>
                  <button type="button" onClick={() => go(currentProject ? 'project-files' : 'workspace')}>{t("My Files")}</button>
                  <button type="button" aria-current={screen === 'magazine' ? 'page' : undefined}
                    onClick={() => go('magazine')}>{t("Fun Fact Magazine")}</button>
                </nav>
              )}
              {!preferences && !creator && nav([['api-management', 'API Management'], ['mode', 'Mode Changer']], 'Workspace options')}
            </div>
          </aside>
        )}
        <div className="app-workspace">
          <main id="main-content" className={isConversation ? 'platform-content conversation-content' : 'platform-content'}
            tabIndex={-1} ref={content}>
            {projectLinks.some(([id]) => id === projectTool) && (
              <nav className="project-tools" aria-label={t("Project tools")}>
                <button type="button" onClick={() => go('workspace')}>{t("Projects")}</button>
                {projectLinks.map(([id, label]) => (
                  <button type="button" key={id} aria-current={projectTool === id ? 'location' : undefined}
                    onClick={() => go(id)}>{t(label)}</button>
                ))}
              </nav>
            )}
            <div hidden={screen !== 'analyzer'}>
              <BandGapAnalyzer active={screen === 'analyzer'} />
              <button className="text-button" type="button"
                onClick={() => returnTo(destinationFor('prediction', creator))}>{t("Back to Predictions")}</button>
            </div>
            {screen !== 'analyzer' && (
              <section className={isConversation ? 'screen-body conversation-screen' : 'screen-body'} aria-labelledby="screen-title">
                {overlay ? (
                  <dialog ref={dialog} className="mode-dialog" open={preview} aria-labelledby="screen-title"
                    onCancel={event => { event.preventDefault(); back() }}>
                    <h2 id="screen-title">{t(title)}</h2>
                    {screen === 'terms' ? (
                      <PolicyReader close={back} />
                    ) : (
                      <>
                        <p>{t("Switch to Miru’s workspace to use the Creator Mode tools.")}</p>
                        <div className="text-actions">
                          <button type="button" className="text-button" onClick={back}>{t("Cancel")}</button>
                          <button type="button" onClick={() => go('miru-chat')}>{t("Confirm")}</button>
                        </div>
                      </>
                    )}
                  </dialog>
                ) : <h2 id="screen-title">
                  {screen === 'welcome' ? <><span lang="zh">空白</span> Blank Page</> : t(title)}
                </h2>}
                {(screen === 'register' || screen === 'terms') &&
                  <div hidden={screen !== 'register'}><AccountEntry register go={go} back={back} /></div>}
                {authenticated && currentProject && projectLinks.some(([id]) => id === projectTool) &&
                  <p className="current-project">{t("Current project:")} {currentProject.name}</p>}
                {!authenticated && (screen === 'task-panel' || screen === 'task-details') &&
                  <SessionPrompt session={session} signIn={() => go('sign-in')} />}
                {authenticated && <div hidden={screen !== 'task-panel'}>
                  <TaskPanel feed={tasks.feed} refresh={tasks.refresh} go={go} openTask={(id) => go('task-details', id)} />
                </div>}
                {authenticated && screen === 'task-details' &&
                  <TaskDetails key={taskId} id={taskId} expired={session.expired} back={back} openPanel={() => go('task-panel')} />}
                {currentProject && authenticated && integrated && <Bookmark key={currentProject.project_id+screen+datasetId}
                  project={currentProject} session={session} screen={screen} dataset={datasetId} go={go}
                  choose={setDatasetId} save={updated=>setCurrentProject(p=>p?.project_id===updated.project_id ? updated:p)}/>}
                {!overlay && screen !== 'register' && screen !== 'task-panel' && screen !== 'task-details' &&
                  <PlatformScreen session={session} screen={screen} composer={composer} go={go} back={back}
                    projectDraft={projectDraft} setProjectDraft={setProjectDraft}
                    currentProject={currentProject} selectProject={selectProject}
                    datasetId={datasetId} selectDataset={setDatasetId}
                    graph={{ settings: graphSettings, onChange: setGraphSettings }}
                    settingsBack={() => returnTo(entry.preferencesSource ?? modeHome)}
                    magazineBack={() => returnTo(entry.magazineSource ?? modeHome)}
                    returnToScreen={(next) => returnTo(destinationFor(next, creator))}
                    frank={frank} lastCourse={lastCourse} mode={mode} />}
              </section>
            )}
          </main>
        </div>
      </div>
    </div>
  )
}

createRoot(document.getElementById('root')!).render(<LanguageProvider><App /></LanguageProvider>)
