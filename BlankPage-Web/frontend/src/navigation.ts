import { screenEnvironment, screens, type Screen } from './screens'

export type Destination = { screen: Screen; creator: boolean; taskId?: string }

export type NavigationEntry = {
  blankPage: 1
  destination: Destination
  trail: Destination[]
  preferencesSource?: Destination
  magazineSource?: Destination
}

const preferences: readonly Screen[] = ['account', 'settings', 'api-management', 'administration', 'mode']

export function destinationFor(screen: Screen, creator: boolean, taskId?: string): Destination {
  const environment = screenEnvironment(screen)
  return {
    screen, creator: environment ? environment === 'miru' : creator,
    ...(screen === 'task-details' && taskId && /^task_[A-Za-z0-9_-]+$/.test(taskId) ? { taskId } : {}),
  }
}

export function locationHash(destination: Destination) {
  return `#${destination.screen}${destination.taskId ? `/${destination.taskId}` : ''}`
}

export function readNavigation(signedIn: boolean): NavigationEntry {
  const [hash, taskId] = window.location.hash.slice(1).split('/')
  const screen = screens.find(([id]) => id === hash)?.[0] ?? (signedIn ? 'conversation' : 'welcome')
  const destination = destinationFor(screen, false, taskId)
  const entry = window.history.state as NavigationEntry | null
  if (entry?.blankPage === 1 && entry.destination.screen === screen &&
      entry.destination.taskId === destination.taskId) return entry
  return { blankPage: 1, destination, trail: [] }
}

export function navigateFrom(entry: NavigationEntry, next: Destination): NavigationEntry {
  return {
    ...entry,
    destination: next,
    trail: [...entry.trail, entry.destination],
    preferencesSource: preferences.includes(next.screen) && !preferences.includes(entry.destination.screen)
      ? entry.destination : entry.preferencesSource,
    magazineSource: next.screen === 'magazine' ? entry.destination : entry.magazineSource,
  }
}

export function returnOffset(entry: NavigationEntry, destination: Destination): number {
  for (let index = entry.trail.length - 1; index >= 0; index--) {
    const prior = entry.trail[index]
    if (prior.screen === destination.screen && prior.creator === destination.creator &&
        prior.taskId === destination.taskId) {
      return index - entry.trail.length
    }
  }
  return 0
}
