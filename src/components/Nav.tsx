// Hauptnavigation mit vier Bereichen: Heute · Kalender · Noten · Mehr – plus „Neu“.
//   iPad/Computer: Leiste links (rail)
//   iPhone:        Leiste unten: schwebende dunkle Leiste mit erhöhtem „+“ in der Mitte.
// Aussehen und Bewegung (Abendglühen, aktive Fläche mit Sonnenpunkt, hüpfendes Symbol, pulsierender Ring
// ums „+“) stehen in styles/sunset.css und styles/shared.css.

import type { Section } from '../lib/router'
import { SKY_ICON } from '../lib/theme'
import { Icon, type IconName } from './Icon'
import { useClock } from './useClock'
import { useTheme } from './ThemeProvider'

const hhmm = (ms: number) => {
  const d = new Date(ms)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

const ITEMS: { section: Section; label: string; icon: IconName }[] = [
  { section: 'heute', label: 'Heute', icon: 'sun' },
  { section: 'kalender', label: 'Kalender', icon: 'calendar' },
  { section: 'noten', label: 'Noten', icon: 'chart' },
  { section: 'mehr', label: 'Mehr', icon: 'grid' },
]

interface NavProps {
  section: Section | null // null = Suche aktiv
  onSection: (s: Section) => void
  onAdd: () => void
  addLabel: string
  canAdd: boolean
}

function Item({ item, active, onClick, rail }: { item: (typeof ITEMS)[number]; active: boolean; onClick: () => void; rail?: boolean }) {
  return (
    <button
      className={`nav-item relative ${rail ? 'h-16 w-full' : 'h-full w-full'}`}
      aria-current={active ? 'page' : undefined}
      onClick={onClick}
    >
      <Icon name={item.icon} className="h-[22px] w-[22px]" strokeWidth={2.1} />
      {item.label}
    </button>
  )
}

export function SideRail({ section, onSection, onAdd, addLabel, canAdd }: NavProps) {
  const { sky } = useTheme()
  const time = useClock(hhmm)
  return (
    <nav aria-label="Bereiche" className="nav-bar nav-rail my-3 ml-3 flex w-[88px] shrink-0 flex-col items-center gap-2 py-4">
      <button
        className="nav-plus mb-3 grid h-14 w-14 place-items-center"
        aria-label={addLabel}
        title={canAdd ? addLabel : 'Offline – Noten nur mit Internet'}
        disabled={!canAdd}
        onClick={onAdd}
      >
        <Icon name="plus" className="h-7 w-7" strokeWidth={2.6} />
      </button>
      {ITEMS.map((item) => (
        <Item key={item.section} item={item} rail active={section === item.section} onClick={() => onSection(item.section)} />
      ))}
      {/* Unten: kleine Uhr mit Sonne bzw. Mond je nach Tageszeit */}
      <div className="rail-clock mt-auto" aria-hidden>
        <Icon name={SKY_ICON[sky]} className="h-5 w-5" strokeWidth={2} />
        <span>{time}</span>
      </div>
    </nav>
  )
}

export function TabBar({ section, onSection, onAdd, addLabel, canAdd }: NavProps) {
  const plus = (
    <button
      className="nav-plus box-content grid h-15 w-15 -translate-y-4 place-items-center border-4 border-(--bg)"
      aria-label={addLabel}
      disabled={!canAdd}
      onClick={onAdd}
    >
      <Icon name="plus" className="h-7 w-7" strokeWidth={2.6} />
    </button>
  )

  return (
    <>
      <div aria-hidden className="nav-fade" />
      <nav
        aria-label="Bereiche"
        className="nav-bar nav-tabs fixed inset-x-3.5 z-30 grid h-[72px] grid-cols-5 items-center px-1.5"
        style={{ bottom: 'calc(env(safe-area-inset-bottom) + 12px)' }}
      >
        {ITEMS.slice(0, 2).map((item) => (
          <Item key={item.section} item={item} active={section === item.section} onClick={() => onSection(item.section)} />
        ))}
        <div className="grid place-items-center">{plus}</div>
        {ITEMS.slice(2).map((item) => (
          <Item key={item.section} item={item} active={section === item.section} onClick={() => onSection(item.section)} />
        ))}
      </nav>
    </>
  )
}
