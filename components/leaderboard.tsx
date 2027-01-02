'use client'

// Community leaderboard dialog — Top Innovations and Top Builders.
// A competitive, social surface: it rewards contribution and gives people a
// reason to return and climb (engagement + retention).

import { Trophy, Eye, Heart, Sparkles, Activity, ArrowRight } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { topInnovations, topBuilders } from '@/lib/leaderboard'
import { impactScore, tierColor, tierFor } from '@/lib/impact'
import type { Project } from '@/lib/api'
import type { TranslationKey } from '@/lib/i18n'

function rank(i: number): string {
  return ['🥇', '🥈', '🥉'][i] ?? `#${i + 1}`
}

export function Leaderboard({
  open,
  onOpenChange,
  projects,
  language,
  tr,
  onOpenProject,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  projects: Project[]
  language: 'en' | 'ar'
  tr: (k: TranslationKey) => string
  onOpenProject: (p: Project) => void
}) {
  const innovations = topInnovations(projects, 10)
  const builders = topBuilders(projects, 10)
  const name = (p: Project) => (language === 'ar' && p.nameAr ? p.nameAr : p.name)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-accent text-white">
              <Trophy className="h-4 w-4" aria-hidden="true" />
            </span>
            {tr('leaderboard')}
          </DialogTitle>
          <DialogDescription>{tr('leaderboardDesc')}</DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="innovations" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="innovations">{tr('topInnovations')}</TabsTrigger>
            <TabsTrigger value="builders">{tr('topBuilders')}</TabsTrigger>
          </TabsList>

          <TabsContent value="innovations" className="mt-3 space-y-2">
            {innovations.map((p, i) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  onOpenProject(p)
                  onOpenChange(false)
                }}
                className="group flex w-full items-center gap-3 rounded-lg border border-border bg-card p-3 text-start transition-colors hover:border-primary/40"
              >
                <span className="w-7 shrink-0 text-center text-lg font-bold tabular-nums">{rank(i)}</span>
                <div className="min-w-0 flex-1">
                  <span className="line-clamp-1 font-medium text-foreground">{name(p)}</span>
                  <p className="line-clamp-1 text-xs text-muted-foreground">{p.field} · {p.author}</p>
                </div>
                <Badge
                  variant="outline"
                  className={`shrink-0 gap-0.5 font-semibold tabular-nums ${tierColor(tierFor(impactScore(p)))}`}
                >
                  <Activity className="h-3 w-3" aria-hidden="true" />
                  {impactScore(p)}
                </Badge>
                <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 rtl:rotate-180" aria-hidden="true" />
              </button>
            ))}
          </TabsContent>

          <TabsContent value="builders" className="mt-3 space-y-2">
            {builders.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">—</p>
            ) : (
              builders.map((b, i) => (
                <div key={b.author} className="flex items-center gap-3 rounded-lg border border-border bg-card p-3">
                  <span className="w-7 shrink-0 text-center text-lg font-bold tabular-nums">{rank(i)}</span>
                  <div className="min-w-0 flex-1">
                    <span className="line-clamp-1 font-medium text-foreground">{b.author}</span>
                    <p className="flex items-center gap-2.5 text-xs text-muted-foreground">
                      <span className="flex items-center gap-0.5"><Sparkles className="h-3 w-3" aria-hidden="true" />{b.projects}</span>
                      <span className="flex items-center gap-0.5"><Heart className="h-3 w-3" aria-hidden="true" />{b.likes}</span>
                      <span className="flex items-center gap-0.5"><Eye className="h-3 w-3" aria-hidden="true" />{b.views}</span>
                    </p>
                  </div>
                  <Badge variant="outline" className="shrink-0 gap-1 border-primary/30 bg-primary/10 text-primary tabular-nums">
                    <Trophy className="h-3 w-3" aria-hidden="true" />
                    {b.score}
                  </Badge>
                </div>
              ))
            )}
          </TabsContent>
        </Tabs>

        <p className="text-center text-[10px] text-muted-foreground">{tr('leaderboardNote')}</p>
      </DialogContent>
    </Dialog>
  )
}
