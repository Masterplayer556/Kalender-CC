// Sonnenstand in der Kachel "Nächster Test": Je näher der Test, desto tiefer steht die Sonne.
// 1 = hoch am Himmel (zwei Wochen oder mehr), 0 = untergegangen (Testtag).
// Wurzel statt linear: In den letzten Tagen sinkt sie deutlich, eine Woche vorher steht sie noch gut sichtbar.

export const SUN_FULL_DAYS = 14

export function sunElevation(daysUntil: number | null): number {
  if (daysUntil === null) return 1 // kein Test geplant: Sonne steht hoch
  const t = Math.min(1, Math.max(0, daysUntil / SUN_FULL_DAYS))
  return Math.round(Math.sqrt(t) * 1000) / 1000
}
