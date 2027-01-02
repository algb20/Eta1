'use client'

// The retention showpiece: daily streak, reputation level, and the weekly
// challenge — the mechanics that bring people back (the Pi Next community award
// is judged largely on whether users return).

import { Flame, Trophy, Target, Zap, CheckCircle2, IdCard } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { getLevel, levelProgress, CHALLENGE_GOAL, type Engagement } from '@/lib/engagement'
import type { TranslationKey } from '@/lib/i18n'

export function EngagementHub({
  engagement,
  tr,
  onOpenPassport,
  onOpenLeaderboard,
}: {
  engagement: Engagement
  tr: (k: TranslationKey) => string
  onOpenPassport?: () => void
  onOpenLeaderboard?: () => void
}) {
  const level = getLevel(engagement.points)
  const progress = Math.round(levelProgress(engagement.points) * 100)
  const toNext = level.next === null ? 0 : Math.max(0, level.next - engagement.points)
  const challengePct = Math.round((Math.min(engagement.challenge, CHALLENGE_GOAL) / CHALLENGE_GOAL) * 100)
  const challengeDone = engagement.challenge >= CHALLENGE_GOAL

  return (
    <Card className="overflow-hidden border-primary/20 bg-gradient-to-br from-primary/5 via-card to-accent/5">
      <CardContent className="p-4 space-y-4">
        {/* Streak + level row */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-warning/15 ring-1 ring-warning/30">
              <Flame className="h-6 w-6 text-warning" aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl font-bold tabular-nums text-foreground">{engagement.streak}</span>
                <span className="text-sm text-muted-foreground">{tr('dayStreak')}</span>
              </div>
              <p className="text-xs text-muted-foreground">
                {tr('longest')}: {engagement.longest} · {engagement.streak > 0 ? tr('keepStreak') : tr('streakNudge')}
              </p>
            </div>
          </div>
          <Badge variant="outline" className="shrink-0 gap-1 border-primary/30 bg-primary/10 text-primary">
            <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
            {tr(level.titleKey)}
          </Badge>
        </div>

        {/* Level progress */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1 font-medium text-foreground">
              <Zap className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              {engagement.points} {tr('points')}
            </span>
            <span className="text-muted-foreground">
              {level.next === null ? `${tr('levelLabel')} MAX` : `${toNext} ${tr('toNext')}`}
            </span>
          </div>
          <Progress value={progress} className="h-2" aria-label={tr('levelLabel')} />
        </div>

        {/* Weekly challenge */}
        <div className="rounded-lg border border-border/60 bg-background/50 p-3 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 font-medium text-foreground">
              {challengeDone ? (
                <CheckCircle2 className="h-4 w-4 text-accent" aria-hidden="true" />
              ) : (
                <Target className="h-4 w-4 text-primary" aria-hidden="true" />
              )}
              {tr('weeklyChallenge')}
            </span>
            <span className="tabular-nums text-muted-foreground">
              {Math.min(engagement.challenge, CHALLENGE_GOAL)}/{CHALLENGE_GOAL}
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            {challengeDone ? tr('challengeComplete') : `${tr('discoverGoal')} (${CHALLENGE_GOAL})`}
          </p>
          <Progress value={challengePct} className="h-1.5" aria-label={tr('weeklyChallenge')} />
        </div>

        {(onOpenPassport || onOpenLeaderboard) && (
          <div className="grid grid-cols-2 gap-2">
            {onOpenLeaderboard && (
              <button
                type="button"
                onClick={onOpenLeaderboard}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-border/60 bg-background/50 py-2 text-xs font-medium text-primary transition-colors hover:bg-primary/10"
              >
                <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                {tr('viewLeaderboard')}
              </button>
            )}
            {onOpenPassport && (
              <button
                type="button"
                onClick={onOpenPassport}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-border/60 bg-background/50 py-2 text-xs font-medium text-primary transition-colors hover:bg-primary/10"
              >
                <IdCard className="h-3.5 w-3.5" aria-hidden="true" />
                {tr('viewPassport')}
              </button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
