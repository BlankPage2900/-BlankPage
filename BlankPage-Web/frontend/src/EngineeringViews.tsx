import { useText } from './language'
import { Action, DatasetImport, type Draft, MissingSelect, Unavailable } from './PlatformViews'
import type { Navigate } from './screens'

function DisabledAction({ children }: { children: string }) {
  return <button type="button" disabled>{children}</button>
}

export function Plan({ stage, draft, setDraft, go, back, returnToScreen }: Draft & {
  stage: 'planning' | 'plan-review' | 'plan-status'
  go: Navigate
  back: () => void
  returnToScreen: Navigate
}) {
  const t = useText()
  if (stage === 'planning') return (
    <>
      <div className="control-grid">
        <MissingSelect label={t("Plan project")} empty={t("No project catalog connected")} />
        <MissingSelect label={t("Dataset for the plan")} empty={t("Select a project first")} />
        <MissingSelect label={t("Model for the plan")} empty={t("Select a project first")} />
      </div>
      <label>{t("Engineering task")}<textarea rows={4} value={draft} onChange={event => setDraft(event.target.value)} /></label>
      <DisabledAction>{t("Draft task plan")}</DisabledAction>
      <h3>{t("Approved plans")}</h3>
      <MissingSelect label={t("Plan")} empty={t("No task service connected")} />
      <div className="text-actions">
        <Action onClick={() => go('plan-review')}>{t("Plan review")}</Action>
        <Action onClick={() => go('plan-status')}>{t("Plan status")}</Action>
      </div>
      <Unavailable>{t("Drafting requires Gemini and project APIs. Approved plans require the task API.")}</Unavailable>
      <Action onClick={back}>{t("Back")}</Action>
    </>
  )
  if (stage === 'plan-review') return (
    <>
      <section className="workspace-detail">
        <h3>{t("Proposed steps and dependencies")}</h3>
        <p>{t("A draft plan is required before steps can be reviewed or approved.")}</p>
        <div className="text-actions"><DisabledAction>{t("Approve and run plan")}</DisabledAction><DisabledAction>{t("Discard draft")}</DisabledAction></div>
      </section>
      <Unavailable>{t("Plan validation, approval, and execution require the engineering task API.")}</Unavailable>
      <Action onClick={() => returnToScreen('planning')}>{t("Back to task planning")}</Action>
    </>
  )
  return (
    <>
      <MissingSelect label={t("Approved plan")} empty={t("No execution service connected")} />
      <details className="workspace-detail" open>
        <summary>{t("Current plan")}</summary>
        <p>{t("Step status, dependencies, and downloads appear when an approved task is loaded.")}</p>
      </details>
      <details className="workspace-detail">
        <summary>{t("Execution controls")}</summary>
        <div className="text-actions">
          {['Pause', 'Resume plan', 'Cancel plan', 'Review retry'].map((label) => <DisabledAction key={label}>{t(label)}</DisabledAction>)}
        </div>
      </details>
      <details className="workspace-detail">
        <summary>{t("Plan revision")}</summary>
        <label>{t("Requested changes")}<textarea rows={3} value={draft} onChange={event => setDraft(event.target.value)} /></label>
        <div className="text-actions">
          {['Allow pause for revision', 'Keep original plan running', 'Draft revised plan', 'Approve revised plan and resume', 'Discard revision'].map((label) => <DisabledAction key={label}>{t(label)}</DisabledAction>)}
        </div>
      </details>
      <Unavailable>{t("Execution controls, cancellation confirmation, revisions, and task artifacts require a connected task worker and persisted job state.")}</Unavailable>
      <Action onClick={back}>{t("Back")}</Action>
    </>
  )
}

export function Dataset({ files, go, backToDataset }: { files: boolean; go: Navigate; backToDataset: () => void }) {
  const t = useText()
  return (
    <>
      {!files && <div className="empty-dataset">
        <strong>{t("No project dataset loaded")}</strong>
        <p>{t("Open a project to import files and inspect columns.")}</p>
      </div>}
      <Action onClick={() => go('workspace')}>{t("Open Projects")}</Action>
      <MissingSelect label={t("Saved dataset")} empty={t("No project selected")} />
      {files ? <DisabledAction>{t("Use project file")}</DisabledAction> : <Action onClick={() => go('project-files')}>{t("Project datasets")}</Action>}
      <DatasetImport />
      {!files && (
        <>
          <details className="workspace-detail"><summary>{t("Column details")}</summary><p>{t("Column types and missing values appear after inspecting a dataset.")}</p></details>
          <details className="workspace-detail"><summary>{t("Quality checks")}</summary><p>{t("Duplicate counts, numeric summaries, and outliers require an inspected dataset.")}</p><DisabledAction>{t("Create version without duplicate rows")}</DisabledAction></details>
        </>
      )}
      <Unavailable>{t("Local selections are cleared when you leave the dataset pages.")}</Unavailable>
      {files && <Action onClick={backToDataset}>{t("Back to Dataset")}</Action>}
    </>
  )
}

export function Models({ stage, go, backToModels }: {
  stage: 'models' | 'training-review' | 'bandgap-model'
  go: Navigate
  backToModels: () => void
}) {
  const t = useText()
  if (stage === 'training-review') return (
    <>
      <h3>{t("Training configuration")}</h3>
      <p>{t("Dataset version, target, features, and parameters appear when a training plan is prepared.")}</p>
      <div className="text-actions"><DisabledAction>{t("Confirm & Run")}</DisabledAction><Action onClick={backToModels}>{t("Back to Models")}</Action></div>
      <h3>{t("Model run results")}</h3>
      <Unavailable>{t("Training, cancellation confirmation, validation metrics, and saved model history require the training API and worker.")}</Unavailable>
    </>
  )
  return (
    <>
      {stage === 'models' && <p className="tool-description">{t("Train a model on a project dataset and review the plan before running.")}</p>}
      {stage === 'models' && <div className="control-grid">
        <MissingSelect label={t("Project dataset")} empty={t("No dataset service connected")} />
        <MissingSelect label={t("Target column")} empty={t("Select a dataset first")} />
        <MissingSelect label={t("Feature columns")} empty={t("Select a dataset first")} />
        <MissingSelect label={t("Model type")} empty={t("No model catalog connected")} />
      </div>}
      <details className="workspace-detail"><summary>{t("Training parameters")}</summary><p>{t("Parameter fields depend on the selected estimator.")}</p></details>
      <div className="text-actions">
        <DisabledAction>{t(stage === 'models' ? 'Review training plan' : 'Confirm request and review parameters')}</DisabledAction>
        <Action onClick={() => go('training-review')}>{t("Training review and results")}</Action>
        {stage === 'models' && <Action onClick={() => go('bandgap-model')}>{t("Band-gap model run")}</Action>}
      </div>
      <Unavailable>{t(stage === 'models' ? 'Training requires project datasets, model configuration, and a training worker.' : 'The band-gap model run requires Matminer data and the training worker.')}</Unavailable>
      {stage === 'bandgap-model' && <Action onClick={backToModels}>{t("Back to Models")}</Action>}
    </>
  )
}

export function Prediction({ go }: { go: Navigate }) {
  const t = useText()
  return (
    <>
      <p className="tool-description">{t("Use a saved model or calculate a band gap with the Varshni equation.")}</p>
      <h3>{t("Saved project model")}</h3>
      <div className="control-grid">
        <MissingSelect label={t("Saved model run")} empty={t("No model history connected")} />
        <MissingSelect label={t("Prediction dataset")} empty={t("No dataset service connected")} />
      </div>
      <DisabledAction>{t("Run dataset prediction")}</DisabledAction>
      <Unavailable>{t("Predicted rows and validation metrics require a saved model and the prediction API.")}</Unavailable>
      <Action onClick={() => go('analyzer')}>{t("Use the Varshni equation")}</Action>
    </>
  )
}

export type GraphSettings = {
  source: string
  chartType: string
  axes?: { dataset: string; x: string; y: string }
  saved?: { id: string; project: string; dataset: string; name: string; x: string; y: string; kind: string }
  lastFailure?: string
}
export type GraphProps = { settings: GraphSettings; onChange: (settings: GraphSettings) => void }

export function Graphs({ settings, onChange }: GraphProps) {
  const t = useText()
  return (
    <>
      <p className="tool-description">{t("Open a project, then return to Graphs and select a saved dataset. Refreshing clears the current project selection.")}</p>
      <div className="control-grid">
        <label>{t("Graph source")} <select value={settings.source} onChange={event => onChange({ ...settings, source: event.target.value })}>
            <option value="Dataset">{t("Dataset")}</option><option value="Model evaluation">{t("Model evaluation")}</option><option value="Latest prediction">{t("Latest prediction")}</option>
          </select>
        </label>
        <MissingSelect label={t("Source data")} empty={t("Open a project first")} />
      </div>
      <details className="workspace-detail" open>
        <summary>{t("Chart settings")}</summary>
        <div className="control-grid">
          <MissingSelect label={t("X axis")} empty={t("Select source data first")} />
          <MissingSelect label={t("Y axis")} empty={t("Select source data first")} />
          <label>{t("Chart type")} <select value={settings.chartType} onChange={event => onChange({ ...settings, chartType: event.target.value })}>
              <option value="Scatter">{t("Scatter")}</option><option value="Line">{t("Line")}</option><option value="Bar">{t("Bar")}</option>
            </select>
          </label>
        </div>
        <DisabledAction>{t("Generate and save graph")}</DisabledAction>
      </details>
      <Unavailable>{t("For an earlier PNG, check your downloads. If you did not download it, select the original dataset and settings to generate another copy.")}</Unavailable>
    </>
  )
}
