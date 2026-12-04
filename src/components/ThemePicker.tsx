// Erscheinungsbild: Automatisch / Hell / Dunkel. Jede Karte zeigt eine kleine Vorschau mit festen Farben –
// unabhängig vom aktuellen Modus ("Automatisch" halb hell, halb dunkel).

import { MODES, MODE_NAMES, type ThemeMode } from '../lib/theme'
import { Icon } from './Icon'
import { useData } from '../data/DataProvider'
import { useTheme } from './ThemeProvider'

const SUN_CUTS = 'linear-gradient(#000 0 56%, transparent 56% 61%, #000 61% 71%, transparent 71% 77%, #000 77% 86%, transparent 86% 92%, #000 92%)'

/** Kleine Szene im Stil der App: Titel mit Sonnenpunkt, grosse Kachel mit Sonne, zwei Kacheln */
function MiniScene({ dark }: { dark: boolean }) {
  const bg = dark ? '#130910' : '#fff4ea'
  const ink = dark ? '#fff1e6' : '#24101c'
  const ambient = dark
    ? 'radial-gradient(70% 60% at 0% 20%, rgb(234 88 12 / 0.28), transparent 70%), radial-gradient(70% 60% at 100% 30%, rgb(225 29 72 / 0.26), transparent 70%)'
    : 'radial-gradient(70% 60% at 0% 20%, rgb(255 190 110 / 0.6), transparent 70%), radial-gradient(70% 60% at 100% 30%, rgb(255 140 175 / 0.5), transparent 70%)'
  const stars = dark
    ? ', radial-gradient(1px 1px at 18% 12%, #fff, transparent), radial-gradient(1px 1px at 52% 8%, #fff, transparent), radial-gradient(1px 1px at 84% 16%, #fff, transparent), radial-gradient(1px 1px at 70% 5%, rgb(255 255 255 / 0.7), transparent)'
    : ''
  return (
    <div className="absolute inset-0 p-3" style={{ backgroundColor: bg, backgroundImage: ambient + stars, color: ink }}>
      <div className="flex items-baseline text-[20px] leading-none font-extrabold tracking-tight">
        Heute
        <span
          className="ml-0.5 inline-block h-[5px] w-[5px] rounded-full"
          style={{ background: 'radial-gradient(circle at 34% 30%, #ffd27a, #f97316 42%, #e11d48 78%)' }}
        />
      </div>
      <div className="mt-2 flex gap-1.5">
        <div
          className="relative h-[58px] flex-[2] overflow-hidden rounded-[12px] p-2 text-white"
          style={{ background: 'linear-gradient(135deg,#d9480f,#e11d48 46%,#b01fb4 80%,#7c3aed)', boxShadow: '0 8px 16px -8px rgb(225 29 72 / 0.7)' }}
        >
          {/* Sonne mit Schnitten */}
          <span
            className="absolute top-[14px] right-[12px] h-8 w-8 rounded-full"
            style={{
              background: 'radial-gradient(circle at 50% 28%, #fff6d8, #ffd27a 46%, #ff9466)',
              maskImage: SUN_CUTS,
              WebkitMaskImage: SUN_CUTS,
            }}
          />
          <div className="relative text-[26px] leading-none font-extrabold tracking-tighter">3</div>
          <div className="relative mt-0.5 text-[10px] italic" style={{ fontFamily: 'var(--font-serif)' }}>
            Tage bis Mathe
          </div>
        </div>
        <div
          className="h-[58px] flex-1 rounded-[12px] p-2"
          style={{ background: dark ? 'linear-gradient(155deg,#45290f,#3c1523)' : 'linear-gradient(155deg,#fff0c4,#ffd2a8)' }}
        >
          <div className="text-[18px] leading-none font-extrabold">15</div>
          <div className="mt-1 h-1 rounded-full" style={{ background: 'linear-gradient(90deg,#f06418,#e11d48,#c026d3)', width: '70%' }} />
        </div>
      </div>
      <div className="mt-1.5 flex h-4 items-center gap-1 rounded-[8px] px-1.5" style={{ background: dark ? '#21111c' : '#ffffff' }}>
        <span className="h-1.5 w-1.5 rounded-full bg-[#f97316]" />
        <span className="h-1.5 w-1.5 rounded-full bg-[#e11d48]" />
        <span className="h-1.5 w-1.5 rounded-full bg-[#9333ea]" />
      </div>
    </div>
  )
}

function Preview({ mode }: { mode: ThemeMode }) {
  return (
    <div className="relative h-[124px] overflow-hidden">
      {mode === 'auto' ? (
        <>
          <MiniScene dark={false} />
          <div className="absolute inset-0" style={{ clipPath: 'polygon(62% 0, 100% 0, 100% 100%, 38% 100%)' }}>
            <MiniScene dark />
          </div>
        </>
      ) : (
        <MiniScene dark={mode === 'dark'} />
      )}
    </div>
  )
}

export function ThemePicker() {
  const { mode, setMode } = useTheme()
  const { setPref } = useData() // gilt auf allen Geräten
  return (
    <section className="space-y-3" aria-labelledby="design-title">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="design-title" className="section-title">
          Erscheinungsbild
        </h2>
        <span className="muted text-[13px]">Der Himmel folgt der Tageszeit</span>
      </div>
      <div className="grid grid-cols-3 gap-3" role="radiogroup" aria-label="Hell oder Dunkel">
        {MODE_NAMES.map((m) => {
          const active = mode === m
          return (
            <button
              key={m}
              role="radio"
              aria-checked={active}
              className={`tile overflow-hidden text-left ${active ? 'ring-[3px] ring-(--accent) ring-offset-2 ring-offset-(--bg)' : ''}`}
              onClick={() => {
                setMode(m)
                setPref('themeMode', m)
              }}
            >
              <Preview mode={m} />
              <div className="flex items-center gap-2 p-3">
                <div className="min-w-0 flex-1">
                  <div className="truncate font-extrabold">{MODES[m].label}</div>
                  <div className="serif muted truncate text-[15px] leading-tight">{MODES[m].description}</div>
                </div>
                {active && (
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-white" style={{ background: 'var(--btn-bg)' }}>
                    <Icon name="check" className="h-3.5 w-3.5" strokeWidth={3} />
                  </span>
                )}
              </div>
            </button>
          )
        })}
      </div>
    </section>
  )
}
