// Community leaderboard — ranks the top innovations and the top builders.
// A visible, competitive surface that rewards contribution and rewards coming
// back (engagement + retention, the Pi Next community-award signals).
// Deterministic and transparent: derived from the same project data the feed uses.

import type { Project } from './api'
import { impactScore } from './impact'

export interface BuilderRank {
  author: string
  projects: number
  likes: number
  views: number
  bestImpact: number
  score: number
}

/** Top innovations by Impact Score, likes as tie-breaker. */
export function topInnovations(projects: Project[], n = 10): Project[] {
  return [...projects]
    .sort((a, b) => impactScore(b) - impactScore(a) || (b.likes ?? 0) - (a.likes ?? 0))
    .slice(0, n)
}

/** Top builders, aggregated from their projects. */
export function topBuilders(projects: Project[], n = 10): BuilderRank[] {
  const map = new Map<string, BuilderRank>()
  for (const p of projects) {
    const author = (p.author ?? '').trim()
    if (!author) continue
    const r = map.get(author) ?? { author, projects: 0, likes: 0, views: 0, bestImpact: 0, score: 0 }
    r.projects += 1
    r.likes += p.likes ?? 0
    r.views += p.views ?? 0
    r.bestImpact = Math.max(r.bestImpact, impactScore(p))
    map.set(author, r)
  }
  const arr = [...map.values()]
  for (const r of arr) {
    // Reputation = best work (40%) + community love (35%) + prolificacy (25%).
    r.score = Math.round(
      r.bestImpact * 0.4 +
        Math.min(100, r.likes / 2) * 0.35 +
        Math.min(100, r.projects * 20) * 0.25,
    )
  }
  return arr.sort((x, y) => y.score - x.score || y.likes - x.likes).slice(0, n)
}
