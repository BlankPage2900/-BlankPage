import { useText } from './language'
import { sandbox, TestComposer, TestRegister } from './TestTools'
import { useState, type ReactNode } from 'react'
import { getMaterials } from './analyzerApi'
import { curriculum } from './curriculum'
import type { Navigate } from './screens'
import { chapters } from './screens'

export function Action({ children, onClick, id }: { children: ReactNode; onClick: () => void; id?: string }) {
  return <button id={id} type="button" className="text-button" onClick={onClick}>{children}</button>
}

export function Unavailable({ children }: { children: ReactNode }) {
  return <p className="availability">{children}</p>
}

export function AccountEntry({ register, go }: { register: boolean; go: Navigate }) {
  const t = useText()
  const [mismatch, setMismatch] = useState(false)
  if (sandbox && register) return <TestRegister go={go} />
  return (
    <div className="entry-form">
      <p className="tool-description"><span lang="zh">空白</span> Blank Page</p>
      <Unavailable>{register
        ? <>Registration is unavailable. Preview only. Use sample details. <span lang="zh">注册暂未开放。仅供预览，请勿填写真实资料。</span></>
        : 'Login is unavailable. Preview only. Use sample details.'}</Unavailable>
      <form onSubmit={event => event.preventDefault()} onInput={event => {
        if (!register) return
        const fields = event.currentTarget.querySelectorAll<HTMLInputElement>('input[type="password"]')
        setMismatch(!!fields[1].value && fields[0].value !== fields[1].value)
      }}>
        <label>{t("Username")}<input placeholder={t("Enter username")} autoComplete="username" required /></label>
        <label>{t("Password")}<input placeholder={t("Enter password")} type="password" autoComplete={register ? 'new-password' : 'current-password'} required /></label>
        {register && <>
          <label>{t("Confirm password")}<input type="password" autoComplete="new-password" required
            aria-invalid={mismatch} aria-describedby={mismatch ? 'password-help' : undefined} /></label>
          {mismatch && <p role="alert" id="password-help">{t("Passwords do not match. Enter the same password in both fields.")}</p>}
          <Action id="open-terms" onClick={() => go('terms')}>{t("Terms & Conditions")}</Action>
          <label className="check-field"><input type="checkbox" required /> {t("I have read and agree to the Terms & Conditions.")}</label>
        </>}
        <button disabled type="submit">{t(register ? 'Register' : 'Login')}</button>
      </form>
      <div className="text-actions">
        <span>{t(register ? 'Already have an account?' : 'New to Blank Page?')}</span>
        <Action onClick={() => go(register ? 'sign-in' : 'register')}>{t(register ? 'Sign In' : 'Register')}</Action>
        <Action onClick={() => go('welcome')}>{t("Back")}</Action>
      </div>
    </div>
  )
}

function Conversation({ history, children }: { history: ReactNode; children: ReactNode }) {
  const t = useText()
  return (
    <div className="conversation">
      <div className="conversation-history" role="region" aria-label={t("Conversation history")} tabIndex={0}>
        <div className="conversation-column">{history}</div>
      </div>
      <div className="conversation-footer">
        <div className="conversation-column">{children}</div>
      </div>
    </div>
  )
}

export type Draft = { draft: string; setDraft: (value: string) => void; pilot?: ReactNode
  turns?:string[]; remember?:(entry:string)=>void }

function Transcript({turns,remember,setDraft}:Draft) {
  const t = useText()
  return turns?.length ? <section aria-live="polite">
    <Action onClick={()=>{remember?.('');setDraft('')}}>{t("New Conversation")}</Action>
    {[...turns].reverse().map((entry,i)=><p key={i} style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{entry}</p>)}
  </section> : null
}

export function Frank({ chapterId, draft, setDraft, pilot, progress, turns, remember }: Draft & { chapterId?: string; progress?: ReactNode }) {
  const t = useText()
  const chapter = chapters.find(([id]) => id === chapterId)

  return (
    <Conversation history={
      <>
        {!chapter && <p className="conversation-intro">{t("Explore a semiconductor question with Frank.")}</p>}
        <Transcript {...{draft,setDraft,turns,remember}} />
        {!chapter && !pilot && (
          <details className="workspace-detail">
            <summary>{t("Recent conversations")}</summary>
            <Action onClick={() => setDraft('')}>{t("New Conversation")}</Action>
            <Unavailable>{t("Conversation history requires Frank’s session service.")}</Unavailable>
          </details>
        )}
        {chapter ? (
          <div>
            {chapter[0] === 'prologue' && <p>{t(curriculum.COURSE_INTRO)}</p>}
            {progress ?? <><p>{t(chapter[1][1])}</p>
            <ol>{chapter[1][2].map((topic) => <li key={topic}>{t(topic)}</li>)}</ol></>}
          </div>
        ) : null}
      </>
    }>
      {pilot ?? <Composer label={t("Ask Frank something")} draft={draft} setDraft={setDraft}
        notice={t(chapter ? 'Draft only. Replies, attachments and progress saving are unavailable.' : 'Draft only. Sending and attachments are unavailable.')} />}
    </Conversation>
  )
}

function Composer({ label, draft, setDraft, notice, agent = 'Frank' }: {
  label: string; notice: string; agent?: 'Frank' | 'Miru'
} & Draft) {
  const t = useText()
  return (
    <>
      {sandbox ? <TestComposer {...{label,draft,setDraft,agent}} /> : <>
      <p className="availability" id="draft-notice">{t(notice)}</p>
      <div className="composer">
        <button type="button" disabled>{t("Attach")}</button>
        <textarea aria-label={t(label)} aria-describedby="draft-notice" placeholder={t(label) + '…'}
          rows={1} value={draft} onChange={(event) => setDraft(event.target.value)} />
        <button type="button" disabled>{t("Send")}</button>
      </div>
      </>}
    </>
  )
}

export function MiruChat({ openPlanning, draft, setDraft, pilot, turns, remember }: Draft & { openPlanning: () => void }) {
  const t = useText()
  const [consent, setConsent] = useState(false)
  return (
    <Conversation history={<><p className="conversation-intro">{t("Coordinate engineering work with Miru.")}</p><Action onClick={openPlanning}>{t("Task Planning")}</Action><Transcript {...{draft,setDraft,turns,remember}} /></>}>
      {pilot ?? (consent || sandbox ? (
        <Composer agent="Miru" label={t("Ask Miru about your engineering work")} draft={draft} setDraft={setDraft}
          notice={t("Draft only. Sending and attachments are unavailable.")} />
      ) : (
        <>
          <Unavailable>{t("Sending and attachments are unavailable. You can draft a message locally.")}</Unavailable>
          <button type="button" onClick={() => setConsent(true)}>{t("Enable local draft")}</button>
        </>
      ))}
    </Conversation>
  )
}

export function ApiManagement({provider}:{provider?:ReactNode}) {
  const t = useText()
  const [status, setStatus] = useState('')
  const [checking, setChecking] = useState(false)

  async function checkAnalyzer() {
    setChecking(true)
    setStatus('Checking connection…')
    try {
      const materials = await getMaterials()
      setStatus(`Band Gap Analyzer API connected. ${materials.length} materials available.`)
    } catch (failure) {
      setStatus(failure instanceof Error ? failure.message : 'Band Gap Analyzer API is unavailable.')
    } finally {
      setChecking(false)
    }
  }

  return (
    <>
      <section className="settings-group">
        <h3>{t("Application APIs")}</h3>
        <p>{t("Check the connection to the Band Gap Analyzer service.")}</p>
        <button className="compact-button" type="button" disabled={checking} onClick={checkAnalyzer}>{t("Check connection")}</button>
        <p role="status">{t(status)}</p>
      </section>
      {provider ?? <section className="settings-group">
        <h3>{t("AI providers")}</h3>
        <p>{t("Frank and Miru require server-side provider configuration. Provider management is pending.")}</p>
      </section>}
    </>
  )
}

export function MissingSelect({ label, empty }: { label: string; empty: string }) {
  const t = useText()
  return <label>{t(label)}<select disabled><option>{t(empty)}</option></select></label>
}

export function DatasetImport() {
  const t = useText()
  const [file, setFile] = useState<File>()
  return (
    <details className="workspace-detail" open>
      <summary>{t("Import dataset")}</summary>
      <div className="control-grid">
        <label>{t("Choose a local file")}<input id="dataset-file" type="file" accept=".csv,.tsv,.json,.xlsx" onChange={(event) => setFile(event.target.files?.[0])} /></label>
        <button type="button" disabled>{t("Add uploaded dataset")}</button>
        <button type="button" disabled>{t("Add BlankPage materials dataset")}</button>
      </div>
      {file && (
        <output htmlFor="dataset-file">
          <span>{t("Local file selected —")} <bdi>{file.name}</bdi></span>
          <span>{t("This file has not been uploaded or imported.")}</span>
        </output>
      )}
    </details>
  )
}
