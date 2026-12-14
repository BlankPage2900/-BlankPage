import { curriculum } from './curriculum'

export const chapters = Object.entries(curriculum.CHAPTERS)

export const screens = [
  ['welcome', 'Welcome', 'Entry'],
  ['sign-in', 'Log in', 'Entry'],
  ['register', 'Create your account', 'Entry'],
  ['terms', 'Terms & Conditions', 'Entry'],
  ['conversation', 'Conversation', 'Frank'],
  ...chapters.map(([id, [title]]) => [`course-${id}`, title, 'Frank / Learning Mode'] as const),
  ['magazine', 'Fun Fact Magazine', 'Shared'],
  ['miru-intro', 'Miru · Creator Mode', 'Creator Mode'],
  ['miru-chat', 'Miru Chat', 'Creator Mode / Miru'],
  ['planning', 'Task Planning', 'Creator Mode / Miru'],
  ['plan-review', 'Plan Review', 'Creator Mode / Miru'],
  ['plan-status', 'Plan Status and Controls', 'Creator Mode / Miru'],
  ['workspace', 'Projects', 'Creator Mode / Workspace'],
  ['create-project', 'Start a New Project', 'Creator Mode / Workspace'],
  ['workspace-history', 'Workspace History and Restore', 'Creator Mode / Workspace'],
  ['dataset', 'Dataset', 'Creator Mode / Workspace'],
  ['project-files', 'Project Datasets', 'Creator Mode / Workspace'],
  ['models', 'Models', 'Creator Mode / Workspace'],
  ['training-review', 'Training Review and Results', 'Creator Mode / Workspace / Models'],
  ['bandgap-model', 'Band-gap Model Run', 'Creator Mode / Workspace / Models'],
  ['prediction', 'Prediction', 'Creator Mode / Workspace'],
  ['analyzer', 'Band Gap Analyzer', 'Creator Mode / Workspace / Prediction'],
  ['graphs', 'Graphs', 'Creator Mode / Workspace'],
  ['task-panel', 'Task Panel', 'Creator Mode / Workspace'],
  ['task-details', 'Task Details', 'Creator Mode / Workspace'],
  ['settings', 'Settings', 'Preferences'],
  ['administration', 'Administration', 'Preferences / Settings'],
  ['api-management', 'API Management', 'Preferences'],
  ['account', 'Account / Profile', 'Preferences'],
  ['mode', 'Mode Changer', 'Preferences'],
  ['creator-confirm', 'Enable Creator Mode?', 'Preferences / Mode Changer'],
] as const

export type Screen = typeof screens[number][0]
export type Navigate = (screen: Screen) => void

export function screenEnvironment(screen: Screen) {
  const group = screens.find(([id]) => id === screen)?.[2]
  if (group?.startsWith('Creator Mode')) return 'miru'
  if (group?.startsWith('Frank')) return 'frank'
  return undefined
}
