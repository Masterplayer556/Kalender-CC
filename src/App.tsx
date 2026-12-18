// Oberste Ebene der App:
//   App → (Einrichtung fehlt?) → AuthProvider → (angemeldet?) → DataProvider → ToastProvider → Shell (Ansichten)

import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { AuthProvider, useAuth } from './data/AuthProvider'
import { DataProvider, useData } from './data/DataProvider'
import { supabaseConfigured } from './lib/supabase'
import { hasPeriod, isCalendarView, lastCalendarView, sectionOf, stepDate, useRoute, type Route, type Section } from './lib/router'
import { HeatmapView } from './views/HeatmapView'
import { toDateKey, todayKey, weekDays } from './lib/dates'
import { asFilters, isFilterActive, matchesFilters, validFilters, type Filters } from './lib/filters'
import { Header } from './components/Header'
import { SideRail, TabBar } from './components/Nav'
import { ThemeProvider } from './components/ThemeProvider'
import { ThemeSync } from './components/ThemeSync'
import { Celebration } from './components/Celebration'
import { Icon } from './components/Icon'
import { SunLoader } from './components/SunLoader'
import { UpdateBanner } from './components/UpdateBanner'
import { HomeView } from './views/HomeView'
import { FilterBar } from './components/FilterBar'
import { StatusBanner } from './components/StatusBanner'
import { EntryEditor, type EditorRequest } from './components/EntryEditor'
import { StudyBlockMenu } from './components/StudyBlockMenu'
import { GradeEditor, type GradeRequest } from './components/GradeEditor'
import { PeriodEditor, type PeriodRequest } from './components/PeriodEditor'
import { GradesView } from './views/GradesView'
import { GradeTimelineView } from './views/GradeTimelineView'
import { ToastProvider } from './components/Toast'
import { TodayPanel } from './components/TodayPanel'
import { useMediaQuery } from './components/useMediaQuery'
import { useClock } from './components/useClock'
import { reducedMotion } from './lib/motion'
import { useSwipe } from './components/useSwipe'
import { MonthView } from './views/MonthView'
import { TimeGrid } from './views/TimeGrid'
import { UpcomingView } from './views/UpcomingView'
import { SearchView } from './views/SearchView'
import { SubjectsView } from './views/SubjectsView'
import { LoginView } from './views/LoginView'
import { SetupMissingView } from './views/SetupMissingView'

const dayOf = (ms: number) => toDateKey(new Date(ms))

export default function App() {
  return (
    <ThemeProvider>
      <UpdateBanner />
      {supabaseConfigured ? (
        <AuthProvider>
          <AuthGate />
        </AuthProvider>
      ) : (
        <SetupMissingView />
      )}
    </ThemeProvider>
  )
}

function AuthGate() {
  const { session, loading } = useAuth()
  if (loading)
    return (
      <div className="app-root items-center justify-center">
        <SunLoader label="Lädt …" />
      </div>
    )
  if (!session) return <LoginView />
  return (
    // key: Bei Benutzerwechsel alles frisch aufbauen
    <DataProvider key={session.user.id} userId={session.user.id}>
      <ThemeSync />
      <ToastProvider>
        <Shell />
      </ToastProvider>
    </DataProvider>
  )
}

function Shell() {
  const { entries, blocks, subjects, loading, online, prefs, setPref, lastSync, error, reload } = useData()
  const [route, navigate] = useRoute()
  const [search, setSearch] = useState('')
  // Filter und zuletzt benutzte Kalender-Ansicht: auf allen Geräten gleich
  // Gelöschte Fächer im Filter werden ignoriert (und beim nächsten Ändern des Filters entfernt)
  const filters = useMemo(
    () => validFilters(asFilters(prefs.filters), loading ? null : new Set(subjects.map((s) => s.id))),
    [prefs.filters, subjects, loading],
  )
  const setFilters = (f: Filters) => setPref('filters', f)
  useEffect(() => {
    if (isCalendarView(route.view) && prefs.calendarView !== route.view) setPref('calendarView', route.view)
  }, [route.view, prefs.calendarView, setPref])
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [editor, setEditor] = useState<EditorRequest | null>(null)
  const [blockMenu, setBlockMenu] = useState<string | null>(null) // id des angetippten Lernblocks
  const [gradeEditor, setGradeEditor] = useState<GradeRequest | null>(null)
  const [periodEditor, setPeriodEditor] = useState<PeriodRequest | null>(null)
  const onGradesTab = (route.view === 'noten' || route.view === 'verlauf') && !search.trim()

  // Tageswechsel: Bleibt die App über Mitternacht offen, zeichnet sie sich neu –
  // sonst zeigten "Heute", Countdowns und "Noch diese Woche" weiter den Stand von gestern.
  // (Was von der Uhrzeit abhängt, holt sich die Zeit selbst über useClock.)
  useClock(dayOf)
  // Monat / Woche / Tag: Zeitraum, der sich vor/zurück wischen lässt
  const isCalendar = !search.trim() && hasPeriod(route.view)
  // iPad / Computer: Navigation als Leiste links, sonst unten (iPhone)
  const rail = useMediaQuery('(min-width: 768px)')
  // iPad im Querformat / Computer: "Heute" als Seitenleiste neben dem Kalender
  const wide = useMediaQuery('(min-width: 1180px)')
  // iPhone (Hochformat): kompakte Monats- und Wochenansicht
  const compact = useMediaQuery('(max-width: 639px)')

  // Animation beim Wechsel: vorwärts gleitet von rechts herein, rückwärts von links, sonst Einblenden.
  // Beim Vor/Zurück bleibt die alte Ansicht kurz stehen (`leaving`) und gleitet zur anderen Seite hinaus.
  const [animation, setAnimation] = useState<'view-next' | 'view-prev' | 'view-fade'>('view-fade')
  const [leaving, setLeaving] = useState<{ key: string; route: Route; dir: 1 | -1; offset: number } | null>(null)
  const viewKey = `${search ? 'suche' : route.view}-${route.date}`

  const changeView = (next: Partial<Route>) => {
    setAnimation('view-fade')
    setLeaving(null)
    navigate(next)
  }
  /** offset: wie weit die Ansicht beim Wischen schon verschoben war (0 bei den Pfeilen) */
  const slideTo = (date: string, direction: 1 | -1, offset = 0) => {
    setAnimation(direction === 1 ? 'view-next' : 'view-prev')
    // "Bewegung reduzieren": keine Animation – die alte Ansicht bliebe sonst bis zu 600 ms stehen
    setLeaving(reducedMotion() ? null : { key: viewKey, route, dir: direction, offset })
    navigate({ date })
  }
  const goStep = (direction: 1 | -1, offset = 0) => slideTo(stepDate(route, direction), direction, offset)
  const goToday = () => {
    const today = todayKey()
    if (today === route.date) return
    slideTo(today, today > route.date ? 1 : -1)
  }

  // Sicherheitsnetz: falls animationend nie kommt, die alte Ansicht trotzdem entfernen
  useEffect(() => {
    if (!leaving) return
    const timer = setTimeout(() => setLeaving(null), 600)
    return () => clearTimeout(timer)
  }, [leaving])

  // Wischen im Kalender = vor/zurück
  const mainRef = useRef<HTMLElement>(null)
  useSwipe(mainRef, goStep, isCalendar)

  // Filter einmal hier anwenden; alle Ansichten bekommen die gefilterten Listen.
  const { visibleEntries, visibleBlocks } = useMemo(() => {
    const visibleEntries = entries.filter((e) => matchesFilters(e, filters))
    const ids = new Set(visibleEntries.map((e) => e.id))
    return { visibleEntries, visibleBlocks: blocks.filter((b) => ids.has(b.entry_id)) }
  }, [entries, blocks, filters])

  /** Bereich der Navigation gewählt: Kalender öffnet die zuletzt benutzte Ansicht */
  const goSection = (section: Section) => {
    setSearch('')
    setFiltersOpen(false)
    if (section === 'kalender') changeView({ view: isCalendarView(route.view) ? route.view : lastCalendarView(prefs.calendarView) })
    else changeView({ view: section })
  }

  const openEntry = (entryId: string) => setEditor({ entryId })
  const openDay = (date: string) => changeView({ view: 'tag', date })
  // Einträge gehen auch offline (werden nachgeschickt, lib/outbox.ts)
  const createAt = (date: string, time?: string) => setEditor({ date, time })

  /** iPad/Computer: Kalender in einer Kachel mit Abstand zum Rand. iPhone: auf einem Blatt bis zum unteren Rand. */
  const framed = (node: ReactNode) =>
    rail ? (
      <div className="h-full px-6 pb-6">
        <div className="tile h-full overflow-hidden">{node}</div>
      </div>
    ) : (
      <div className="cal-sheet h-full overflow-hidden">{node}</div>
    )

  function renderView(route: Route) {
    if (search.trim()) return <SearchView query={search} entries={visibleEntries} onOpenEntry={openEntry} />
    switch (route.view) {
      case 'heute':
        return (
          <HomeView
            entries={visibleEntries}
            blocks={visibleBlocks}
            onOpenEntry={openEntry}
            onOpenBlock={setBlockMenu}
            onOpenPeriod={setPeriodEditor}
            onOpenGrade={setGradeEditor}
            onGo={(view) => changeView({ view })}
          />
        )
      case 'monat':
        return framed(
          <MonthView
            date={route.date}
            entries={visibleEntries}
            blocks={visibleBlocks}
            onOpenDay={openDay}
            onOpenEntry={openEntry}
            onOpenBlock={setBlockMenu}
            onOpenPeriod={(periodId) => setPeriodEditor({ periodId })}
            compact={compact}
          />
        )
      case 'woche':
      case 'tag':
        return framed(
          <TimeGrid
            days={route.view === 'woche' ? weekDays(route.date) : [route.date]}
            entries={visibleEntries}
            blocks={visibleBlocks}
            onOpenEntry={openEntry}
            onOpenBlock={setBlockMenu}
            onCreateAt={createAt}
            onOpenDay={route.view === 'woche' ? openDay : undefined}
            onOpenPeriod={(periodId) => setPeriodEditor({ periodId })}
            compact={compact}
          />
        )
      case 'liste':
        return (
          <UpcomingView
            entries={visibleEntries}
            onOpenEntry={openEntry}
            onOpenGrade={setGradeEditor}
            onOpenBlock={setBlockMenu}
            onOpenPeriod={setPeriodEditor}
            showToday={false}
          />
        )
      case 'heatmap':
        return (
          <HeatmapView
            date={route.date}
            entries={visibleEntries}
            blocks={visibleBlocks}
            onOpenEntry={openEntry}
            onOpenBlock={setBlockMenu}
            onOpenPeriod={(periodId) => setPeriodEditor({ periodId })}
            onOpenDay={openDay}
          />
        )
      case 'noten':
        return (
          <GradesView
            onOpenGrade={setGradeEditor}
            onGoSubjects={() => changeView({ view: 'mehr' })}
            onOpenTimeline={() => changeView({ view: 'verlauf' })}
          />
        )
      case 'verlauf':
        return <GradeTimelineView onOpenGrade={setGradeEditor} onBack={() => changeView({ view: 'noten' })} />
      case 'mehr':
        return <SubjectsView onOpenPeriod={setPeriodEditor} />
    }
  }

  const addLabel = onGradesTab ? 'Neue Note' : 'Neuer Eintrag'
  const onAdd = () => (onGradesTab ? setGradeEditor({}) : createAt(route.view === 'tag' ? route.date : todayKey()))
  const navProps = {
    section: search.trim() ? null : sectionOf(route.view),
    onSection: goSection,
    onAdd,
    addLabel,
    canAdd: online || !onGradesTab, // Noten nur mit Internet
  }

  return (
    <div className="app-root flex-row!">
      {rail && <SideRail {...navProps} />}
      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          route={route}
          navigate={changeView}
          onStep={goStep}
          onToday={goToday}
          search={search}
          onSearch={setSearch}
          filtersOpen={filtersOpen}
          filterActive={isFilterActive(filters)}
          onToggleFilters={() => setFiltersOpen(!filtersOpen)}
        />
        {filtersOpen && <FilterBar filters={filters} onChange={setFilters} />}
        <StatusBanner />

        <div className="flex min-h-0 flex-1">
          <main ref={mainRef} className="relative min-h-0 min-w-0 flex-1 overflow-hidden">
            {loading ? (
              <SunLoader label="Lädt Einträge …" />
            ) : !lastSync && (error || !online) ? (
              // Noch nie geladen und kein Offline-Stand auf dem Gerät: Die Ansichten hätten nur leere Listen und
              // sagten z. B. «Kein Test – Geniess es!», obwohl die Daten bloss nicht geladen werden konnten.
              <div role="alert" className="mx-auto flex h-full max-w-md flex-col items-center justify-center gap-3 p-6 text-center">
                <Icon name="alert" className="h-10 w-10 text-slate-400" />
                <h2 className="text-lg font-bold">Deine Einträge sind noch nicht da</h2>
                <p className="muted text-sm">
                  {online
                    ? 'Sie konnten nicht geladen werden. Versuch es gleich nochmals.'
                    : 'Ohne Internet gibt es auf diesem Gerät noch keinen gespeicherten Stand. Sobald du online bist, lädt die App sie.'}
                </p>
                {online && (
                  <button className="btn-primary" onClick={reload}>
                    Erneut versuchen
                  </button>
                )}
              </div>
            ) : (
              // Als Liste mit key: React behält die alte Ansicht (samt Scroll-Position) als `leaving`,
              // die neue wird frisch aufgebaut → beide Animationen laufen gleichzeitig.
              [
                leaving && leaving.key !== viewKey && (
                  <div
                    key={leaving.key}
                    aria-hidden
                    className={`view-layer pointer-events-none ${leaving.dir === 1 ? 'view-leave-next' : 'view-leave-prev'}`}
                    style={{ '--from-x': `${leaving.offset}px` } as CSSProperties}
                    onAnimationEnd={(e) => e.target === e.currentTarget && setLeaving(null)}
                  >
                    {renderView(leaving.route)}
                  </div>
                ),
                <div key={viewKey} data-view-current className={`view-layer ${animation}`}>
                  {renderView(route)}
                </div>,
              ]
            )}
          </main>
          {wide && isCalendar && route.view !== 'heatmap' && !loading && (
            <aside className="w-80 shrink-0 overflow-y-auto p-3 pr-5 pb-10">
              <TodayPanel
                entries={visibleEntries}
                blocks={visibleBlocks}
                onOpenEntry={openEntry}
                onOpenBlock={setBlockMenu}
                onOpenPeriod={setPeriodEditor}
              />
            </aside>
          )}
        </div>
      </div>

      {!rail && <TabBar {...navProps} />}
      <Celebration />

      {/* key: bei jedem Öffnen ein frisches Formular */}
      {editor && (
        <EntryEditor
          key={JSON.stringify(editor)}
          request={editor}
          onClose={() => setEditor(null)}
          onOpenGrade={setGradeEditor}
        />
      )}
      {gradeEditor && (
        <GradeEditor key={JSON.stringify(gradeEditor)} request={gradeEditor} onClose={() => setGradeEditor(null)} />
      )}
      {periodEditor && (
        <PeriodEditor key={JSON.stringify(periodEditor)} request={periodEditor} onClose={() => setPeriodEditor(null)} />
      )}
      {blockMenu && (
        <StudyBlockMenu
          blockId={blockMenu}
          onClose={() => setBlockMenu(null)}
          onOpenEntry={(id) => {
            setBlockMenu(null)
            openEntry(id)
          }}
        />
      )}
    </div>
  )
}
