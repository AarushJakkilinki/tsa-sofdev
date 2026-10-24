import { useCallback, useEffect, useState } from 'react'
import type { ConceptId } from './content'

export type Route =
  | { name: 'town' }
  | { name: 'lesson'; concept: ConceptId }
  | { name: 'level'; id: string }
  | { name: 'exercise'; id: string }
  | { name: 'review'; mode: 'review' | 'bash' }
  | { name: 'progress' }
  | { name: 'settings' }

export function routeToHash(route: Route): string {
  switch (route.name) {
    case 'town':
      return '#/town'
    case 'lesson':
      return `#/lesson/${route.concept}`
    case 'level':
      return `#/level/${route.id}`
    case 'exercise':
      return `#/exercise/${route.id}`
    case 'review':
      return route.mode === 'bash' ? '#/review/bash' : '#/review'
    case 'progress':
      return '#/progress'
    case 'settings':
      return '#/settings'
  }
}

export function parseHash(hash: string): Route {
  const clean = hash.replace(/^#\/?/, '')
  const [head, second] = clean.split('/')
  switch (head) {
    case 'lesson':
      return { name: 'lesson', concept: (second ?? 'sequence') as ConceptId }
    case 'level':
      return { name: 'level', id: second ?? '' }
    case 'exercise':
      return { name: 'exercise', id: second ?? '' }
    case 'review':
      return { name: 'review', mode: second === 'bash' ? 'bash' : 'review' }
    case 'progress':
      return { name: 'progress' }
    case 'settings':
      return { name: 'settings' }
    default:
      return { name: 'town' }
  }
}

export function useRoute(): [Route, (route: Route) => void] {
  const [route, setRoute] = useState<Route>(() =>
    parseHash(typeof window === 'undefined' ? '' : window.location.hash),
  )

  useEffect(() => {
    const onChange = () => setRoute(parseHash(window.location.hash))
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  const go = useCallback((next: Route) => {
    window.location.hash = routeToHash(next)
    setRoute(next)
  }, [])

  return [route, go]
}
