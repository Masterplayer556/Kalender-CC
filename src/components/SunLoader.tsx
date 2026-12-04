// Ladeanzeige: eine kleine Sonne geht über einem Horizont auf und unter (Aussehen: .sun-loader in sunset.css).

export function SunLoader({ label }: { label: string }) {
  return (
    <div className="sun-loader-wrap" role="status">
      <span className="sun-loader" aria-hidden>
        <span />
      </span>
      <span className="serif muted text-xl">{label}</span>
    </div>
  )
}
