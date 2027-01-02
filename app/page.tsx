'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Search, Home, Leaf, Settings, Filter, TrendingUp, Shield, FlaskConical, Video, FileText, Users, BarChart3, Lock, Upload, Eye, ArrowUpDown, PlayCircle, Heart, Share2, HelpCircle, Activity, LogOut, Globe, Bookmark, GitCompare, X, Sparkles, ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Progress } from '@/components/ui/progress'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { useToast } from '@/hooks/use-toast'
import { Toaster } from '@/components/ui/toaster'
import { AdminDashboard } from '@/components/admin-dashboard'
import { ProjectUpload } from '@/components/project-upload'
import { TeamWorkspace } from '@/components/team-workspace'
import { OnboardingHelp } from '@/components/onboarding-help'
import { MarketingIntelligence } from '@/components/marketing-intelligence'
import { RadarFeed } from '@/components/radar-feed'
import { SettingsDialog } from '@/components/settings-dialog'
import { ProjectDetail } from '@/components/project-detail'
import { ProfileDialog } from '@/components/profile-dialog'
import { ImpactDashboard } from '@/components/impact-dashboard'
import { CompareDialog } from '@/components/compare-dialog'
import { PiProvider, usePi } from '@/components/pi-provider'
import { LanguageSwitcher } from '@/components/language-switcher'
import { TranslateEngineMount, storedLang } from '@/components/translate-engine'
import { SwRegister } from '@/components/sw-register'
import { FIELDS } from '@/lib/config'
import { t, type Lang } from '@/lib/i18n'
import { dictLangFor, isRtl } from '@/lib/languages'
import { getSaved, persistSaved } from '@/lib/saved'
import { recordVisit, awardPoints, advanceChallenge, type Engagement } from '@/lib/engagement'
import { EngagementHub } from '@/components/engagement-hub'
import { SmartMatch } from '@/components/smart-match'
import { ImpactPassport } from '@/components/impact-passport'
import { Leaderboard } from '@/components/leaderboard'
import { impactScore, tierFor, tierColor } from '@/lib/impact'
import {
  getProjects, getPlatformStats, logEvent, incrementView, toggleLike, toggleFollow,
  type Project, type PlatformStats,
} from '@/lib/api'

const getClassificationColor = (c: string) => {
  switch (c) {
    case 'Official': return 'bg-accent/20 text-accent border-accent/30'
    case 'Safe': return 'bg-green-500/20 text-green-400 border-green-500/30'
    case 'Experimental': return 'bg-warning/20 text-warning border-warning/30'
    case 'Undocumented': return 'bg-red-500/20 text-red-400 border-red-500/30'
    default: return 'bg-muted text-muted-foreground'
  }
}

const initials = (name: string) => name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()

function EtaApp() {
  const { toast } = useToast()
  const pi = usePi()

  const [currentLang, setCurrentLang] = useState<string>('en')
  const language: Lang = dictLangFor(currentLang)
  const direction: 'rtl' | 'ltr' = isRtl(currentLang) ? 'rtl' : 'ltr'

  const [activeTab, setActiveTab] = useState('discover')
  const [searchQuery, setSearchQuery] = useState('')
  const [filterField, setFilterField] = useState('all')
  const [savedOnly, setSavedOnly] = useState(false)
  const [saved, setSaved] = useState<Set<string>>(new Set())
  const [sortBy, setSortBy] = useState<'impact' | 'sustainability' | 'reliability'>('impact')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [showAdmin, setShowAdmin] = useState(false)
  const [showTeamWorkspace, setShowTeamWorkspace] = useState(false)
  const [showUpload, setShowUpload] = useState(false)
  const [selectedProject, setSelectedProject] = useState<Project | null>(null)
  const [selectedAuthor, setSelectedAuthor] = useState<string | null>(null)
  const [showOnboarding, setShowOnboarding] = useState(false)
  const [showMarketing, setShowMarketing] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [showImpact, setShowImpact] = useState(false)
  const [compareIds, setCompareIds] = useState<string[]>([])
  const [showCompare, setShowCompare] = useState(false)
  const [showSmartMatch, setShowSmartMatch] = useState(false)
  const [showPassport, setShowPassport] = useState(false)
  const [showLeaderboard, setShowLeaderboard] = useState(false)

  const [projects, setProjects] = useState<Project[]>([])
  const [stats, setStats] = useState<PlatformStats | null>(null)
  const [loadingProjects, setLoadingProjects] = useState(true)
  const [engagement, setEngagement] = useState<Engagement | null>(null)

  const tr = useCallback((k: Parameters<typeof t>[1]) => t(language, k), [language])

  // Restore persisted language + first-run onboarding, and record today's visit
  // (drives the daily streak — the core retention loop).
  useEffect(() => {
    setCurrentLang(storedLang())
    setSaved(new Set(getSaved()))
    if (typeof window !== 'undefined' && !localStorage.getItem('eta_onboarded')) setShowOnboarding(true)
    const r = recordVisit()
    setEngagement(r.engagement)
    if (r.isNewDay && r.streakIncreased && r.engagement.streak > 1) {
      toast({ title: `🔥 ${r.engagement.streak} · ${t(dictLangFor(storedLang()), 'welcomeBackStreak')}` })
    }
    logEvent('visit', { streak: r.engagement.streak })
  }, [])

  // Apply language direction to the document.
  useEffect(() => {
    if (typeof document === 'undefined') return
    document.documentElement.lang = currentLang
    document.documentElement.dir = direction
  }, [currentLang, direction])

  const loadProjects = useCallback(async () => {
    setLoadingProjects(true)
    const list = await getProjects()
    setProjects(list)
    setStats(await getPlatformStats(list))
    setLoadingProjects(false)
  }, [])

  useEffect(() => {
    loadProjects()
    logEvent('page_view', { path: '/' })
  }, [loadProjects])

  // Open a project directly from a shared deep link (/?project=<id>).
  const deepLinkDone = useRef(false)
  useEffect(() => {
    if (deepLinkDone.current || projects.length === 0 || typeof window === 'undefined') return
    const pid = new URLSearchParams(window.location.search).get('project')
    if (!pid) return
    const p = projects.find((x) => x.id === pid)
    if (p) { deepLinkDone.current = true; setSelectedProject(p); incrementView(p.id) }
  }, [projects])

  // -------- Hardware / browser BACK button handling -----------------------
  // Prevents the Pi Browser back button from exiting the app: it closes any
  // open overlay, then returns to the home tab, then (double-press) exits.
  const backState = useRef({ overlayOpen: false, closeAll: () => {}, tab: 'discover' })
  backState.current = {
    overlayOpen:
      selectedProject !== null || selectedAuthor !== null || showAdmin || showUpload || showTeamWorkspace ||
      showMarketing || showOnboarding || filtersOpen || showSettings || showImpact || showCompare || showSmartMatch || showPassport || showLeaderboard,
    closeAll: () => {
      setSelectedProject(null); setSelectedAuthor(null); setShowAdmin(false); setShowUpload(false)
      setShowTeamWorkspace(false); setShowMarketing(false); setShowOnboarding(false)
      setFiltersOpen(false); setShowSettings(false); setShowImpact(false); setShowCompare(false)
      setShowSmartMatch(false); setShowPassport(false); setShowLeaderboard(false)
    },
    tab: activeTab,
  }
  const lastBackPress = useRef(0)
  useEffect(() => {
    if (typeof window === 'undefined') return
    window.history.pushState({ eta: true }, '')
    const onPop = () => {
      const s = backState.current
      if (s.overlayOpen) { s.closeAll(); window.history.pushState({ eta: true }, ''); return }
      if (s.tab !== 'discover') { setActiveTab('discover'); window.history.pushState({ eta: true }, ''); return }
      const now = Date.now()
      if (now - lastBackPress.current < 2000) {
        window.history.back() // allow the platform to leave the app
      } else {
        lastBackPress.current = now
        toast({ title: t(dictLangFor(storedLang()), 'pressBackAgain') })
        window.history.pushState({ eta: true }, '')
      }
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const filteredProjects = useMemo(() => {
    const q = searchQuery.toLowerCase()
    return projects
      .filter((p) => {
        const matchesSearch = p.name.toLowerCase().includes(q) || (p.description ?? '').toLowerCase().includes(q) || (p.nameAr ?? '').includes(searchQuery)
        const matchesField = filterField === 'all' || p.field === filterField
        return matchesSearch && matchesField && (!savedOnly || saved.has(p.id))
      })
      .sort((a, b) => {
        if (sortBy === 'impact') return b.impact - a.impact
        if (sortBy === 'sustainability') return b.sustainability - a.sustainability
        const rel = (p: Project) => {
          let s = 0
          if (p.classification === 'Official') s += 40
          else if (p.classification === 'Safe') s += 30
          else if (p.classification === 'Experimental') s += 20
          if (p.verified) s += 30
          return s
        }
        return rel(b) - rel(a)
      })
  }, [projects, searchQuery, filterField, sortBy, savedOnly, saved])

  const followingProjects = useMemo(() => projects.filter((p) => pi.myFollows.has(p.id)), [projects, pi.myFollows])
  const trendingProjects = useMemo(() => {
    const now = Date.now()
    const score = (p: Project) => {
      const ageDays = Math.max(0.5, (now - new Date(p.createdAt).getTime()) / 86400000)
      return (p.likes * 2 + p.views * 0.1) / Math.pow(ageDays + 1, 0.4)
    }
    return [...projects].sort((a, b) => score(b) - score(a)).slice(0, 6)
  }, [projects])

  const handleConnect = useCallback(async () => { await pi.signIn() }, [pi])

  useEffect(() => { if (pi.error) toast({ title: pi.error, variant: 'destructive' }) }, [pi.error, toast])
  useEffect(() => {
    if (pi.isAuthenticated && pi.profile) logEvent('pi_authentication', { status: 'connected' }, pi.profile.pi_uid)
  }, [pi.isAuthenticated, pi.profile])

  const requireAuth = useCallback(() => {
    if (!pi.isAuthenticated) { toast({ title: tr('signInRequired') }); return false }
    return true
  }, [pi.isAuthenticated, toast, tr])

  const handleLike = useCallback(async (project: Project) => {
    if (!requireAuth() || !pi.token) return
    const wasLiked = pi.myLikes.has(project.id)
    pi.setLiked(project.id, !wasLiked)
    setProjects((prev) => prev.map((p) => p.id === project.id ? { ...p, likes: Math.max(0, p.likes + (wasLiked ? -1 : 1)) } : p))
    try {
      const { liked, likes } = await toggleLike(project.id, pi.token)
      pi.setLiked(project.id, liked)
      setProjects((prev) => prev.map((p) => p.id === project.id ? { ...p, likes } : p))
      logEvent('project_like', { projectId: project.id, liked }, pi.profile?.pi_uid)
      if (liked) setEngagement(awardPoints('like'))
    } catch (e: any) {
      pi.setLiked(project.id, wasLiked)
      setProjects((prev) => prev.map((p) => p.id === project.id ? { ...p, likes: Math.max(0, p.likes + (wasLiked ? 1 : -1)) } : p))
      toast({ title: e?.message || 'Action failed', variant: 'destructive' })
    }
  }, [requireAuth, pi, toast])

  const handleFollow = useCallback(async (project: Project) => {
    if (!requireAuth() || !pi.token) return
    const wasFollowing = pi.myFollows.has(project.id)
    pi.setFollowing(project.id, !wasFollowing)
    try {
      const { following } = await toggleFollow(project.id, pi.token)
      pi.setFollowing(project.id, following)
      logEvent('project_follow', { projectId: project.id, following }, pi.profile?.pi_uid)
      if (following) setEngagement(awardPoints('follow'))
    } catch (e: any) {
      pi.setFollowing(project.id, wasFollowing)
      toast({ title: e?.message || 'Action failed', variant: 'destructive' })
    }
  }, [requireAuth, pi, toast])

  const handleShare = useCallback(async (project: Project) => {
    const url = `${typeof window !== 'undefined' ? window.location.origin : ''}/?project=${project.id}`
    try {
      if (typeof navigator !== 'undefined' && (navigator as any).share) {
        await (navigator as any).share({ title: project.name, url })
      } else if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(url)
      }
      toast({ title: tr('shared'), description: tr('shareDesc') })
      setEngagement(awardPoints('share'))
    } catch { /* cancelled */ }
    logEvent('project_share', { projectId: project.id }, pi.profile?.pi_uid)
  }, [toast, tr, pi.profile])

  const openVideo = useCallback((project: Project) => {
    setSelectedAuthor(null)
    setSelectedProject(project)
    incrementView(project.id)
    logEvent('project_view', { projectId: project.id }, pi.profile?.pi_uid)
    awardPoints('view')
    const { engagement: e2, justCompleted } = advanceChallenge()
    setEngagement(e2)
    if (justCompleted) toast({ title: tr('challengeComplete') })
  }, [pi.profile, tr, toast])

  const openAuthor = useCallback((author: string) => {
    setSelectedProject(null)
    setSelectedAuthor(author)
    logEvent('author_view', { author }, pi.profile?.pi_uid)
  }, [pi.profile])

  const toggleSave = useCallback((project: Project) => {
    setSaved((prev) => {
      const next = new Set(prev)
      const has = next.has(project.id)
      if (has) next.delete(project.id); else next.add(project.id)
      persistSaved([...next])
      if (!has) setEngagement(awardPoints('save'))
      toast({ title: has ? tr('removedToast') : tr('savedToast') })
      logEvent('project_save', { projectId: project.id, saved: !has }, pi.profile?.pi_uid)
      return next
    })
  }, [toast, tr, pi.profile])

  const toggleCompare = useCallback((project: Project) => {
    setCompareIds((prev) => {
      if (prev.includes(project.id)) return prev.filter((x) => x !== project.id)
      if (prev.length >= 3) { toast({ title: tr('compareHint') }); return prev }
      setEngagement(awardPoints('compare'))
      return [...prev, project.id]
    })
  }, [toast, tr])

  const compareProjects = useMemo(
    () => compareIds.map((id) => projects.find((p) => p.id === id)).filter(Boolean) as Project[],
    [compareIds, projects],
  )

  const name = (p: Project) => (language === 'ar' && p.nameAr ? p.nameAr : p.name)
  const desc = (p: Project) => (language === 'ar' && p.descriptionAr ? p.descriptionAr : p.description)

  const totalCarbon = stats?.co2Saved ?? 0

  return (
    <div className="min-h-screen bg-muted/40 flex justify-center" dir={direction}>
      <div className="relative w-full max-w-md bg-background min-h-screen pb-24 shadow-xl sm:border-x border-border/60">
      {/* Auth banner */}
      {!pi.isAuthenticated && (
        <Alert className="m-4 bg-gradient-to-r from-primary/10 via-accent/10 to-primary/10 border-primary/30 shadow-sm">
          <Lock className="h-4 w-4 text-primary" />
          <AlertDescription className="flex items-center justify-between gap-3">
            <div className="flex-1">
              <span className="text-sm font-medium">{tr('secureAccess')}</span>
              <p className="text-xs text-muted-foreground mt-0.5">{tr('signInToUnlock')}</p>
            </div>
            <Button size="sm" className="ml-2 shadow-md" disabled={pi.loading} onClick={handleConnect}>
              <Shield className="h-3 w-3 mr-1.5" />
              {pi.loading ? tr('connecting') : tr('connect')}
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border bg-background/98 backdrop-blur-xl supports-[backdrop-filter]:bg-background/60 shadow-sm">
        <div className="flex items-center justify-between px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icon.svg" alt="Eta" width={36} height={36} className="h-9 w-9 shrink-0 rounded-xl shadow-lg" />
            <div>
              <h1 className="text-xl font-bold text-foreground leading-none">Eta</h1>
              <p className="text-[10px] text-muted-foreground leading-none mt-0.5">{tr('tagline')}</p>
            </div>
            <Badge variant="outline" className="ml-2 bg-green-500/10 text-green-500 border-green-500/30 text-[10px] h-5">
              <Activity className="h-2.5 w-2.5 mr-1 animate-pulse" />
              {tr('live')}
            </Badge>
          </div>

          <div className="flex items-center gap-1">
            {pi.isAuthenticated && pi.profile && (
              <div className="hidden sm:flex items-center gap-1.5 mr-1">
                <Avatar className="h-7 w-7 border border-border">
                  <AvatarImage src={pi.profile.avatar_url || undefined} />
                  <AvatarFallback className="text-[10px]">{initials(pi.profile.username)}</AvatarFallback>
                </Avatar>
                <span className="text-xs font-medium max-w-[80px] truncate">{pi.profile.username}</span>
              </div>
            )}
            <Button variant="ghost" size="icon" aria-label={tr('about')} onClick={() => setShowOnboarding(true)} className="bg-transparent">
              <HelpCircle className="h-5 w-5" />
            </Button>

            <LanguageSwitcher current={currentLang} />

            <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" aria-label={tr('filtersSorting')} className="bg-transparent"><Filter className="h-5 w-5" /></Button>
              </SheetTrigger>
              <SheetContent side={direction === 'rtl' ? 'left' : 'right'}>
                <SheetHeader>
                  <SheetTitle>{tr('filtersSorting')}</SheetTitle>
                  <SheetDescription>{tr('advancedOptions')}</SheetDescription>
                </SheetHeader>
                <div className="mt-6 space-y-4">
                  <div>
                    <label className="text-sm font-medium mb-2 block">{tr('sortBy')}</label>
                    <Select value={sortBy} onValueChange={(v) => setSortBy(v as any)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="impact">{tr('impactScore')}</SelectItem>
                        <SelectItem value="sustainability">{tr('sustainability')}</SelectItem>
                        <SelectItem value="reliability">{tr('reliability')}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-2 block">{tr('field')}</label>
                    <Select value={filterField} onValueChange={setFilterField}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">{tr('allFields')}</SelectItem>
                        {FIELDS.map((f) => <SelectItem key={f} value={f}>{f}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <label className="text-sm font-medium flex items-center gap-2"><Bookmark className="h-4 w-4" />{tr('savedOnly')}</label>
                    <Switch checked={savedOnly} onCheckedChange={setSavedOnly} />
                  </div>
                  <div className="pt-4 border-t border-border/50">
                    <p className="text-xs text-muted-foreground mb-2">{tr('quickActions')}</p>
                    <div className="space-y-2">
                      <Button variant="outline" size="sm" className="w-full justify-start bg-transparent" onClick={() => { setFiltersOpen(false); setShowUpload(true) }}>
                        <Upload className="h-3.5 w-3.5 mr-2" />{tr('submitProject')}
                      </Button>
                      {pi.isAdmin && (
                        <>
                          <Button variant="outline" size="sm" className="w-full justify-start bg-transparent" onClick={() => { setFiltersOpen(false); setShowAdmin(true) }}>
                            <Shield className="h-3.5 w-3.5 mr-2" />{tr('adminDashboard')}
                          </Button>
                          <Button variant="outline" size="sm" className="w-full justify-start bg-transparent" onClick={() => { setFiltersOpen(false); setShowMarketing(true) }}>
                            <TrendingUp className="h-3.5 w-3.5 mr-2" />{tr('marketingAI')}
                          </Button>
                        </>
                      )}
                      {pi.isAuthenticated && (
                        <Button variant="outline" size="sm" className="w-full justify-start bg-transparent" onClick={() => pi.signOut()}>
                          <LogOut className="h-3.5 w-3.5 mr-2" />{tr('signOut')}
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </SheetContent>
            </Sheet>

            <Button variant="ghost" size="icon" aria-label={tr('settings')} className="bg-transparent" onClick={() => setShowSettings(true)}><Settings className="h-5 w-5" /></Button>
          </div>
        </div>

        {/* Search */}
        <div className="px-4 pb-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground rtl:left-auto rtl:right-3" />
            <Input
              type="search"
              placeholder={tr('searchPlaceholder')}
              className="pl-10 rtl:pl-3 rtl:pr-10"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                if (e.target.value.length > 2) logEvent('search', { query: e.target.value }, pi.profile?.pi_uid)
              }}
            />
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="relative px-4 py-4 space-y-4">
        {/* Aurora glow */}
        <div aria-hidden className="pointer-events-none absolute inset-x-0 -top-6 h-56 bg-gradient-to-b from-primary/20 via-accent/8 to-transparent blur-2xl" />

        {/* Flagship: Smart Match (problem → solution) */}
        <button
          type="button"
          onClick={() => setShowSmartMatch(true)}
          className="relative group w-full overflow-hidden rounded-2xl border border-primary/30 bg-gradient-to-br from-primary/15 via-card to-accent/15 p-4 text-start shadow-sm transition-all hover:border-primary/50 hover:shadow-md"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-accent text-white shadow-lg">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 font-semibold text-foreground">
                {tr('smartMatch')}
                <Badge variant="outline" className="border-accent/40 bg-accent/10 text-[10px] text-accent">NEW</Badge>
              </div>
              <p className="line-clamp-1 text-xs text-muted-foreground">{tr('smartMatchDesc')}</p>
            </div>
            <ArrowRight className="h-5 w-5 shrink-0 text-primary transition-transform group-hover:translate-x-0.5 rtl:rotate-180" aria-hidden="true" />
          </div>
        </button>

        {/* Momentum / retention */}
        {engagement && <EngagementHub engagement={engagement} tr={tr} onOpenPassport={() => setShowPassport(true)} onOpenLeaderboard={() => setShowLeaderboard(true)} />}

        <div className="relative grid grid-cols-2 gap-3">
          <StatCard icon={<Eye className="h-3.5 w-3.5 text-accent" />} label={tr('totalViews')} value={(stats?.totalViews ?? 0).toLocaleString()} tone="accent" />
          <StatCard icon={<Leaf className="h-3.5 w-3.5 text-green-500" />} label={tr('co2Saved')} value={totalCarbon.toLocaleString()} badge={tr('kgReduced')} tone="green" />
          <StatCard icon={<TrendingUp className="h-3.5 w-3.5 text-yellow-500" />} label={tr('engagements')} value={(stats?.engagements ?? 0).toLocaleString()} tone="yellow" />
          <StatCard icon={<Shield className="h-3.5 w-3.5 text-blue-500" />} label={tr('piUsers')} value={(stats?.piUsers ?? 0).toLocaleString()} badge={tr('verified')} tone="blue" />
        </div>

        <Card className="relative border-dashed bg-card/40">
          <CardContent className="space-y-2.5 py-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-accent shadow-md">
                  <Leaf className="h-4 w-4 text-white" />
                </div>
                <div>
                  <span className="text-sm font-bold">Eta Platform</span>
                  <p className="text-[10px] text-muted-foreground">{tr('officialHub')}</p>
                </div>
              </div>
              <Badge variant="outline" className="border-accent/30 bg-accent/15 text-[10px] text-accent">
                <Shield className="h-3 w-3 mr-1" />Pi Network
              </Badge>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <Badge variant="secondary" className="text-[10px]">{tr('multiLanguage')}</Badge>
              <Badge variant="secondary" className="text-[10px]">{tr('vrReady')}</Badge>
              <Badge variant="secondary" className="text-[10px]">{tr('teamWorkspaces')}</Badge>
              <Badge variant="secondary" className="text-[10px]">{tr('liveStreaming')}</Badge>
              <Badge variant="secondary" className="text-[10px]">{tr('aiPowered')}</Badge>
            </div>
            <div className="flex items-center justify-between border-t border-border/50 pt-2 text-[10px] text-muted-foreground">
              <span className="flex items-center gap-1.5"><Lock className="h-3 w-3" />{tr('blockchainLogs')}</span>
              <span className="font-mono">v1.0.0</span>
            </div>
          </CardContent>
        </Card>

        <div className="relative flex items-center justify-between px-1 pt-1">
          <button
            type="button"
            onClick={() => setFiltersOpen(true)}
            className="flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
            {tr('sortedBy')}: <span className="font-medium capitalize text-foreground">{sortBy}</span>
          </button>
          <Badge variant="outline" className="text-[10px]">{filteredProjects.length} {tr('projects')}</Badge>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="relative w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="discover">{tr('discover')}</TabsTrigger>
            <TabsTrigger value="trending">{tr('trending')}</TabsTrigger>
            <TabsTrigger value="following">{tr('following')}</TabsTrigger>
            <TabsTrigger value="radar"><Globe className="h-3.5 w-3.5 mr-1" />{tr('radar')}</TabsTrigger>
          </TabsList>

          <TabsContent value="discover" className="mt-4 space-y-4">
            {loadingProjects ? (
              <div className="space-y-4">{[0, 1, 2].map((i) => <ProjectSkeleton key={i} />)}</div>
            ) : filteredProjects.length === 0 ? (
              <div className="text-center py-12"><p className="text-muted-foreground">{savedOnly ? tr('savedEmpty') : tr('noProjects')}</p></div>
            ) : (
              filteredProjects.map((project) => (
                <ProjectCard key={project.id} project={project} displayName={name(project)} displayDesc={desc(project)}
                  liked={pi.myLikes.has(project.id)} following={pi.myFollows.has(project.id)}
                  onLike={() => handleLike(project)} onFollow={() => handleFollow(project)}
                  onShare={() => handleShare(project)} onWatch={() => openVideo(project)} onAuthor={() => openAuthor(project.author)} saved={saved.has(project.id)} onSave={() => toggleSave(project)} tr={tr} />
              ))
            )}
          </TabsContent>

          <TabsContent value="trending" className="mt-4 space-y-4">
            {trendingProjects.map((project) => (
              <Card key={project.id} className="overflow-hidden hover:border-accent/50 transition-colors">
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-accent" />
                    <CardTitle className="text-base">{name(project)}</CardTitle>
                  </div>
                  <CardDescription className="text-sm">{desc(project)}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">{project.likes} {tr('supporters')}</span>
                    <Badge variant="outline" className={getClassificationColor(project.classification)}>{project.classification}</Badge>
                  </div>
                </CardContent>
              </Card>
            ))}
          </TabsContent>

          <TabsContent value="following" className="mt-4 space-y-4">
            {!pi.isAuthenticated ? (
              <div className="text-center py-12">
                <p className="text-muted-foreground mb-4">{tr('connectToFollow')}</p>
                <Button onClick={handleConnect} disabled={pi.loading}>
                  <Shield className="h-4 w-4 mr-2" />{tr('signInWithPi')}
                </Button>
              </div>
            ) : followingProjects.length === 0 ? (
              <div className="text-center py-12"><p className="text-muted-foreground">{tr('followingEmpty')}</p></div>
            ) : (
              followingProjects.map((project) => (
                <ProjectCard key={project.id} project={project} displayName={name(project)} displayDesc={desc(project)}
                  liked={pi.myLikes.has(project.id)} following={pi.myFollows.has(project.id)}
                  onLike={() => handleLike(project)} onFollow={() => handleFollow(project)}
                  onShare={() => handleShare(project)} onWatch={() => openVideo(project)} onAuthor={() => openAuthor(project.author)} saved={saved.has(project.id)} onSave={() => toggleSave(project)} tr={tr} />
              ))
            )}
          </TabsContent>

          <TabsContent value="radar" className="mt-4">
            <RadarFeed language={language} />
          </TabsContent>
        </Tabs>

        {/* Footer */}
        <footer className="pt-6 pb-2 text-center space-y-2">
          <div className="flex items-center justify-center gap-2 text-muted-foreground">
            <Leaf className="h-4 w-4 text-accent" />
            <span className="text-sm font-semibold">Eta</span>
            <span className="text-[10px]">v1.0.0</span>
          </div>
          <p className="text-[11px] text-muted-foreground max-w-xs mx-auto">{tr('footerTagline')}</p>
          <div className="flex items-center justify-center gap-3 text-xs">
            <a href="/privacy/" className="text-accent hover:underline">{tr('privacy')}</a>
            <span className="text-muted-foreground">·</span>
            <a href="/terms/" className="text-accent hover:underline">{tr('terms')}</a>
          </div>
        </footer>
      </main>

      {/* Dialogs */}
      <Dialog open={showOnboarding} onOpenChange={(o) => { setShowOnboarding(o); if (!o && typeof window !== 'undefined') localStorage.setItem('eta_onboarded', '1') }}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogTitle className="sr-only">Welcome to Eta</DialogTitle>
          <OnboardingHelp language={language} onComplete={() => { setShowOnboarding(false); if (typeof window !== 'undefined') localStorage.setItem('eta_onboarded', '1') }} />
        </DialogContent>
      </Dialog>

      <Dialog open={showAdmin} onOpenChange={setShowAdmin}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{tr('platformAdmin')}</DialogTitle>
            <DialogDescription>{tr('adminSub')}</DialogDescription>
          </DialogHeader>
          <AdminDashboard onChanged={loadProjects} />
        </DialogContent>
      </Dialog>

      <Dialog open={showUpload} onOpenChange={setShowUpload}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogTitle className="sr-only">{tr('submitInnovation')}</DialogTitle>
          <ProjectUpload language={language} onSubmitted={() => { setShowUpload(false); loadProjects() }} />
        </DialogContent>
      </Dialog>

      <Dialog open={showTeamWorkspace} onOpenChange={setShowTeamWorkspace}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{tr('teamCollab')}</DialogTitle>
            <DialogDescription>{tr('teamSub')}</DialogDescription>
          </DialogHeader>
          <TeamWorkspace language={language} />
        </DialogContent>
      </Dialog>

      <Dialog open={showMarketing} onOpenChange={setShowMarketing}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{tr('marketingTitle')}</DialogTitle>
            <DialogDescription>{tr('marketingSub')}</DialogDescription>
          </DialogHeader>
          <MarketingIntelligence stats={stats} />
        </DialogContent>
      </Dialog>

      <Dialog open={showImpact} onOpenChange={setShowImpact}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{tr('impactTitle')}</DialogTitle>
            <DialogDescription>{tr('impactSub')}</DialogDescription>
          </DialogHeader>
          <ImpactDashboard
            projects={projects}
            stats={stats}
            language={language}
            isAdmin={pi.isAdmin}
            onOpenAdmin={() => { setShowImpact(false); if (pi.isAdmin) setShowAdmin(true) }}
          />
        </DialogContent>
      </Dialog>

      <ProjectDetail
        project={selectedProject}
        allProjects={projects}
        language={language}
        onClose={() => setSelectedProject(null)}
        onLike={handleLike}
        onFollow={handleFollow}
        onShare={handleShare}
        onSelect={(p) => openVideo(p)}
        onAuthor={(author) => openAuthor(author)}
        saved={selectedProject ? saved.has(selectedProject.id) : false}
        onSave={(p) => toggleSave(p)}
        compareActive={selectedProject ? compareIds.includes(selectedProject.id) : false}
        onToggleCompare={(p) => toggleCompare(p)}
      />

      <ProfileDialog
        author={selectedAuthor}
        allProjects={projects}
        language={language}
        onClose={() => setSelectedAuthor(null)}
        onSelectProject={(p) => openVideo(p)}
      />

      <CompareDialog
        open={showCompare}
        onOpenChange={setShowCompare}
        projects={compareProjects}
        language={language}
        onRemove={(id) => setCompareIds((prev) => prev.filter((x) => x !== id))}
      />

      <SmartMatch
        open={showSmartMatch}
        onOpenChange={setShowSmartMatch}
        projects={projects}
        language={language}
        tr={tr}
        onOpenProject={openVideo}
      />

      <ImpactPassport
        open={showPassport}
        onOpenChange={setShowPassport}
        engagement={engagement}
        username={pi.profile?.username ?? ''}
        tr={tr}
        onShared={() => { setEngagement(awardPoints('share')); toast({ title: tr('passportCopied') }) }}
      />

      <Leaderboard
        open={showLeaderboard}
        onOpenChange={setShowLeaderboard}
        projects={projects}
        language={language}
        tr={tr}
        onOpenProject={openVideo}
      />

      {/* Floating compare bar */}
      {compareIds.length > 0 && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-full border border-border bg-background/95 backdrop-blur-xl px-3 py-2 shadow-lg">
          <Button size="sm" className="h-8 rounded-full" disabled={compareIds.length < 2} onClick={() => setShowCompare(true)}>
            <GitCompare className="h-3.5 w-3.5 mr-1.5" />{tr('compare')} ({compareIds.length})
          </Button>
          <Button variant="ghost" size="icon" className="h-7 w-7 bg-transparent" aria-label={tr('clear')} onClick={() => setCompareIds([])}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      )}

      {/* Bottom nav */}
      <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md z-50 border-t border-border bg-background/98 backdrop-blur-xl supports-[backdrop-filter]:bg-background/60 shadow-lg">
        <div className="grid grid-cols-4 gap-1 px-2 py-2.5">
          <NavButton active={activeTab === 'discover'} icon={<Home className="h-5 w-5" />} label={tr('home')} onClick={() => { setActiveTab('discover'); if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' }) }} />
          <NavButton active={showImpact} icon={<BarChart3 className="h-5 w-5" />} label={tr('analytics')} onClick={() => setShowImpact(true)} />
          <NavButton active={showTeamWorkspace} icon={<Users className="h-5 w-5" />} label={tr('teams')} onClick={() => setShowTeamWorkspace(true)} />
          <NavButton active={showUpload} icon={<Upload className="h-5 w-5" />} label={tr('upload')} onClick={() => setShowUpload(true)} />
        </div>
      </nav>

      <SettingsDialog
        open={showSettings}
        onOpenChange={setShowSettings}
        language={language}
        currentLang={currentLang}
        onOpenAdmin={() => { if (pi.isAdmin) setShowAdmin(true) }}
      />

      <TranslateEngineMount />
      <SwRegister />
      <Toaster />
      </div>
    </div>
  )
}

function StatCard({ icon, label, value, badge, tone }: { icon: React.ReactNode; label: string; value: string; badge?: string; tone: 'accent' | 'green' | 'yellow' | 'blue' }) {
  const tones: Record<string, string> = {
    accent: 'from-accent/10 to-card border-accent/20',
    green: 'from-green-500/10 to-card border-green-500/20',
    yellow: 'from-yellow-500/10 to-card border-yellow-500/20',
    blue: 'from-blue-500/10 to-card border-blue-500/20',
  }
  const text: Record<string, string> = { accent: 'text-accent', green: 'text-green-500', yellow: 'text-yellow-500', blue: 'text-blue-500' }
  const ring: Record<string, string> = {
    accent: 'bg-accent/15 ring-accent/25', green: 'bg-green-500/15 ring-green-500/25',
    yellow: 'bg-yellow-500/15 ring-yellow-500/25', blue: 'bg-blue-500/15 ring-blue-500/25',
  }
  return (
    <Card className={`overflow-hidden bg-gradient-to-br ${tones[tone]} transition-all hover:shadow-md`}>
      <CardContent className="p-3.5">
        <div className="mb-2 flex items-center gap-2">
          <div className={`flex h-7 w-7 items-center justify-center rounded-lg ring-1 ${ring[tone]}`}>{icon}</div>
          <span className="text-xs text-muted-foreground">{label}</span>
        </div>
        <div className={`text-[26px] font-bold leading-none tabular-nums ${text[tone]}`}>{value}</div>
        {badge && <Badge variant="outline" className={`mt-2 text-[10px] ${ring[tone]} ${text[tone]} border-current`}>{badge}</Badge>}
      </CardContent>
    </Card>
  )
}

function NavButton({ active, icon, label, onClick }: { active: boolean; icon: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <Button variant="ghost" size="sm" className={`bg-transparent ${active ? 'text-accent' : 'text-muted-foreground'}`} onClick={onClick}>
      <div className="flex flex-col items-center gap-1">{icon}<span className="text-xs">{label}</span></div>
    </Button>
  )
}

function ProjectCard({ project, displayName, displayDesc, liked, following, onLike, onFollow, onShare, onWatch, onAuthor, saved, onSave, tr }: {
  project: Project; displayName: string; displayDesc: string | null; liked: boolean; following: boolean
  onLike: () => void; onFollow: () => void; onShare: () => void; onWatch: () => void; onAuthor: () => void
  saved: boolean; onSave: () => void
  tr: (k: Parameters<typeof t>[1]) => string
}) {
  return (
    <Card className="overflow-hidden hover:border-accent/50 transition-all hover:shadow-lg duration-300 animate-fade-in">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 flex-1 min-w-0 cursor-pointer" onClick={onAuthor}>
            <Avatar className="h-10 w-10 border border-border">
              <AvatarImage src={project.authorAvatar || undefined} alt={project.author} />
              <AvatarFallback>{initials(project.author)}</AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <p className="text-sm font-medium truncate hover:text-accent transition-colors">{project.author}</p>
                {project.verified && <Shield className="h-3.5 w-3.5 text-accent flex-shrink-0" />}
              </div>
              <p className="text-xs text-muted-foreground">{project.field}</p>
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <Button variant="ghost" size="icon" className="h-7 w-7 bg-transparent" aria-label={tr('save')} onClick={onSave}>
              <Bookmark className={`h-4 w-4 ${saved ? 'fill-accent text-accent' : 'text-muted-foreground'}`} />
            </Button>
            <Badge variant="outline" className={`gap-0.5 font-semibold tabular-nums ${tierColor(tierFor(impactScore(project)))}`} title={tr('impactScore')}>
              <Activity className="h-3 w-3" aria-hidden="true" />{impactScore(project)}
            </Badge>
            <Badge variant="outline" className={getClassificationColor(project.classification)}>{project.classification}</Badge>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        <div>
          <CardTitle className="text-base mb-1.5 cursor-pointer hover:text-accent transition-colors" onClick={onWatch}>{displayName}</CardTitle>
          <CardDescription className="text-sm leading-relaxed">{displayDesc}</CardDescription>
        </div>
        <div className="flex items-center gap-2">
          {project.hasVideo && <Badge variant="secondary" className="text-xs"><Video className="h-3 w-3 mr-1" />{tr('video')}</Badge>}
          {project.hasDocuments && <Badge variant="secondary" className="text-xs"><FileText className="h-3 w-3 mr-1" />{tr('docs')}</Badge>}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs"><span className="text-muted-foreground">{tr('impact')}</span><span className="font-medium">{project.impact}%</span></div>
            <Progress value={project.impact} className="h-1.5" />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs"><span className="text-muted-foreground">{tr('sustainability')}</span><span className="font-medium">{project.sustainability}%</span></div>
            <Progress value={project.sustainability} className="h-1.5 [&>div]:bg-green-500" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border/50">
          <Metric color="text-green-500" value={`${Math.abs(project.carbon).toLocaleString()}`} unit="kg CO₂" />
          {project.waterSaved > 0 && <Metric color="text-blue-500" value={project.waterSaved.toLocaleString()} unit="L H₂O" />}
          {project.energyGenerated > 0 && <Metric color="text-yellow-500" value={project.energyGenerated.toLocaleString()} unit="kWh" />}
          <div className="flex items-center gap-1.5"><FlaskConical className="h-3.5 w-3.5 text-muted-foreground" /><span className="text-xs text-muted-foreground">{project.stage}</span></div>
        </div>
      </CardContent>

      <CardFooter className="pt-0 pb-4">
        <div className="space-y-2 w-full">
          <div className="flex items-center gap-2">
            {project.hasVideo && (
              <Button variant="outline" size="sm" className="flex-1 bg-transparent" onClick={onWatch}>
                <PlayCircle className="h-3.5 w-3.5 mr-1.5" />{tr('watch')}
              </Button>
            )}
            <Button variant="outline" size="sm" className={`flex-1 bg-transparent ${following ? 'text-accent border-accent/40' : ''}`} onClick={onFollow}>
              <Shield className="h-3.5 w-3.5 mr-1.5" />{following ? tr('following') : tr('follow')}
            </Button>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" className={`flex-1 bg-transparent ${liked ? 'text-red-500 border-red-500/40' : ''}`} onClick={onLike}>
              <Heart className={`h-3.5 w-3.5 mr-1.5 ${liked ? 'fill-current' : ''}`} />{project.likes}
            </Button>
            <Button variant="outline" size="sm" className="flex-1 bg-transparent" onClick={onShare}>
              <Share2 className="h-3.5 w-3.5 mr-1.5" />{tr('share')}
            </Button>
          </div>
        </div>
      </CardFooter>
    </Card>
  )
}

function Metric({ color, value, unit }: { color: string; value: string; unit: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <Leaf className={`h-3.5 w-3.5 ${color}`} />
      <span className="text-xs"><span className={`font-medium ${color}`}>{value}</span><span className="text-muted-foreground ml-0.5">{unit}</span></span>
    </div>
  )
}

function ProjectSkeleton() {
  return (
    <Card className="overflow-hidden">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-3">
          <Skeleton className="h-10 w-10 rounded-full" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-3 w-20" />
          </div>
          <Skeleton className="h-5 w-16 rounded-full" />
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-5/6" />
        <div className="grid grid-cols-2 gap-3 pt-1">
          <Skeleton className="h-6 w-full" />
          <Skeleton className="h-6 w-full" />
        </div>
      </CardContent>
      <CardFooter className="pt-0 pb-4">
        <div className="flex gap-2 w-full">
          <Skeleton className="h-8 flex-1" />
          <Skeleton className="h-8 flex-1" />
        </div>
      </CardFooter>
    </Card>
  )
}

export default function Page() {
  return (
    <PiProvider>
      <EtaApp />
    </PiProvider>
  )
}
