import { LanguageSwitch, useText } from './language'
import { PilotComposer } from './PilotComposer'
import { Course, Magazine, Provider, integrated } from './ReleaseViews'
import { ProjectOperations } from './ProjectOperations'
import { AccountEntry, Action, ApiManagement, type Draft, Frank, MiruChat, Unavailable } from './PlatformViews'
import { Dataset, type GraphProps, Graphs, Models, Plan, Prediction } from './EngineeringViews'
import { CreateProject, type Project, WorkspaceDirectory } from './ProjectViews'
import { DatasetWorkspace } from './DatasetWorkspace'
import { GraphWorkspace } from './GraphWorkspace'
import type { Navigate, Screen } from './screens'
import { Login, SessionPrompt, type Session } from './session'

type ProjectDraft = { name: string; description: string }

export function PlatformScreen({ session, screen, composer, currentProject, selectProject, datasetId, selectDataset, projectDraft, setProjectDraft, graph, go, back, settingsBack, magazineBack, returnToScreen, frank, lastCourse, mode }: {
  datasetId: string
  selectDataset: (id: string) => void
  currentProject?: Project
  selectProject: (project?: Project) => void
  session: Session
  screen: Screen
  composer: Draft
  projectDraft: ProjectDraft
  setProjectDraft: (value: ProjectDraft) => void
  graph: GraphProps
  go: Navigate
  back: () => void
  settingsBack: () => void
  magazineBack: () => void
  returnToScreen: Navigate
  frank: Screen
  lastCourse: Screen
  mode: string
}) {
  const t = useText()
  const live = integrated && !!session.user
  if ((import.meta.env.MODE === 'pilot' || live) && session.user &&
      (screen === 'conversation' || screen === 'miru-chat' || live && screen.startsWith('course-'))) {
    const agent = screen === 'miru-chat' ? 'Miru' : 'Frank'
    composer = {...composer, pilot: <PilotComposer key={session.user.user_id + screen}
      {...composer} owner={session.user.user_id} agent={agent} expire={session.expired}
      settings={live ? ()=>go('api-management') : undefined} />}
  }
  if (screen.startsWith('course-')) return <Frank {...composer} chapterId={screen.slice(7)}
    progress={live ? <Course key={screen} session={session} id={screen.slice(7)}/> : undefined} />
  if (live && ['planning','plan-review','plan-status','models','training-review','bandgap-model','prediction'].includes(screen)) {
    return currentProject ? <ProjectOperations key={currentProject.project_id+screen} session={session}
      project={currentProject.project_id} selected={datasetId} select={selectDataset} screen={screen} go={go}/> :
      <><Action onClick={()=>go('workspace')}>{t('Open Projects')}</Action>
        <Action onClick={()=>go('analyzer')}>{t('Use the Varshni equation')}</Action></>
  }

  switch (screen) {
    case 'welcome':
      return <>
        <p>{t("一个平台，一片天空，一张白纸。")}</p>
        <div className="text-actions">
          <Action onClick={() => go('register')}>{t("Register")}</Action>
          <Action onClick={() => go('sign-in')}>{t("Login")}</Action>
        </div>
        <Action id="welcome-terms" onClick={() => go('terms')}>{t("Terms & Conditions")}</Action>
      </>
    case 'sign-in':
      if (session.preview) return <AccountEntry register={false} go={go} />
      if (session.phase === 'active') return <><p>{t("Signed in as")} {session.user?.username}</p>
        <Action onClick={() => go('task-panel')}>{t("Open Task Panel")}</Action>
        <Action onClick={() => go('account')}>{t("Account")}</Action></>
      if (session.phase === 'checking' || session.phase === 'failed')
        return <><SessionPrompt session={session} signIn={() => go('sign-in')} /><Action onClick={back}>{t("Back")}</Action></>
      return <Login session={session} back={back} />
    case 'conversation':
      return <Frank {...composer} />
    case 'magazine':
      if (live) return <><Magazine session={session}/><Action onClick={magazineBack}>{t('Back')}</Action></>
      return <><section aria-label={t("Published articles")}><h3>{t("Semiconductor articles")}</h3><Unavailable>{t("Published articles and fun facts require the publication API.")}</Unavailable></section><Action onClick={magazineBack}>{t("Back")}</Action></>
    case 'miru-intro':
      return <><p>{t("Miru（ミルー）helps plan engineering tasks and work with project datasets.")}</p><div className="text-actions"><Action onClick={() => go('miru-chat')}>{t("Get started")}</Action><Action onClick={() => go('workspace')}>{t("Open Workspace")}</Action><Action onClick={() => go(frank)}>{t("Back to Frank")}</Action></div></>
    case 'miru-chat':
      return <MiruChat {...composer} openPlanning={() => go('planning')} />
    case 'planning':
    case 'plan-review':
    case 'plan-status':
      // These forms are unbound. Key by task and revision before enabling record selection.
      return <Plan stage={screen} {...composer} go={go} back={back} returnToScreen={returnToScreen} />
    case 'workspace':
    case 'create-project':
    case 'workspace-history':
      if (!session.preview && session.phase !== 'active')
        return <SessionPrompt session={session} signIn={() => go('sign-in')} />
      return screen === 'create-project'
        ? <CreateProject session={session} go={go} select={selectProject} draft={projectDraft}
            change={setProjectDraft} back={() => returnToScreen('workspace')} />
        : <WorkspaceDirectory key={screen} session={session} go={go} current={currentProject}
            select={selectProject} recent={screen === 'workspace-history'} />
    case 'dataset':
    case 'project-files':
      if (!session.preview && !session.user) return <SessionPrompt session={session} signIn={() => go('sign-in')} />
      if (currentProject && !session.preview) return <DatasetWorkspace key={currentProject.project_id}
        plan={()=>go('planning')}
        session={session} project={currentProject.project_id} selected={datasetId} select={selectDataset}
        files={screen === 'project-files'}
        navigate={() => screen === 'project-files' ? returnToScreen('dataset') : go('project-files')} />
      return live ? <Action onClick={()=>go('workspace')}>{t("Open Projects")}</Action> :
        <Dataset files={screen === 'project-files'} go={go} backToDataset={() => returnToScreen('dataset')} />
    case 'models':
    case 'training-review':
    case 'bandgap-model':
      return <Models stage={screen} go={go} backToModels={() => returnToScreen('models')} />
    case 'prediction':
      return <Prediction go={go} />
    case 'graphs':
      if (!session.preview && !session.user) return <SessionPrompt session={session} signIn={() => go('sign-in')} />
      if (currentProject && session.phase === 'active') return <GraphWorkspace key={currentProject.project_id}
        {...graph} session={session} project={currentProject.project_id} selected={datasetId}
        select={selectDataset} openDatasets={() => go('dataset')} />
      return <><Action onClick={() => go('workspace')}>{t("Open Projects")}</Action>{!live && <Graphs {...graph} />}</>
    case 'settings':
      return <>
        <section className="settings-group"><LanguageSwitch /></section>
        <section className="settings-group">
          <h3>{t("Workspace")}</h3>
          <div className="setting-row">{t("Current mode:")} {t(mode)}<Action onClick={() => go('mode')}>{t("Mode Changer")}</Action></div>
          <div className="setting-row">{t("Application APIs")}<Action onClick={() => go('api-management')}>{t("API Management")}</Action></div>
          <div className="setting-row">{t("Learning Mode")}<Action onClick={() => go(frank)}>{t("Open Frank")}</Action></div>
          <div className="setting-row">{t("Creator Mode")}<Action id="open-creator-dialog" onClick={() => go('creator-confirm')}>{t("Open Miru")}</Action></div>
          <div className="setting-row">{t("Account options")}<Action onClick={() => go('account')}>{t("Open account")}</Action></div>
        </section>
        {!integrated && <section className="settings-group"><h3>{t("Administration")}</h3><Action onClick={() => go('administration')}>{t("Open administration")}</Action></section>}
        <Action onClick={settingsBack}>{t("Back")}</Action>
      </>
    case 'administration':
      if (integrated) return <Action onClick={()=>returnToScreen('settings')}>{t('Back to Settings')}</Action>
      return <><section className="settings-group"><h3>{t("Administrator access")}</h3><p>{t("Administrator tools require a verified owner session.")}</p></section><section className="settings-group"><h3>{t("Review")}</h3><p>{t("Publication and knowledge review require the review service.")}</p></section><section className="settings-group"><h3>{t("Recovery")}</h3><p>{t("Backup and recovery operations require the authorized recovery service.")}</p></section><Action onClick={() => returnToScreen('settings')}>{t("Back to Settings")}</Action></>
    case 'account':
      return <>{session.phase === 'active' ? <>
        <section className="settings-group"><h3>{t("Profile")}</h3><label>{t("Username")}<input readOnly value={session.user?.username} /></label></section>
        <section className="settings-group"><h3>{t("Session")}</h3><button type="button" onClick={session.logout}>{t("Sign out")}</button></section>
      </> : <SessionPrompt session={session} signIn={() => go('sign-in')} />}
      <Action onClick={settingsBack}>{t("Back")}</Action></>
    case 'api-management':
      return <><ApiManagement provider={live ? <Provider session={session}/> : undefined} /><Action onClick={back}>{t("Back")}</Action></>
    case 'mode':
      return <><p>{t("Current mode:")} {t(mode)}</p><div className="text-actions"><Action onClick={() => go('conversation')}>{t("Conversation Mode")}</Action><Action onClick={() => go(lastCourse)}>{t("Learning Mode")}</Action><Action id="open-creator-dialog" onClick={() => go('creator-confirm')}>{t("Creator Mode")}</Action><Action onClick={back}>{t("Cancel")}</Action></div></>
    default:
      return null
  }
}
