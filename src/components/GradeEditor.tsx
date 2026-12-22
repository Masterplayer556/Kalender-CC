// Dialog "Neue Note" / "Note bearbeiten".

import { useState, type FormEvent } from 'react'
import { useData } from '../data/DataProvider'
import { canGradeTest, formatGrade, gradeClass, gradeLabel } from '../lib/grades'
import { formatDate, todayKey } from '../lib/dates'
import { Modal } from './Modal'
import { useToast } from './Toast'

export interface GradeRequest {
  gradeId?: string // bestehende Note bearbeiten
  subjectId?: string // vorausgewähltes Fach (z. B. "+ Note" in der Fach-Karte)
  entryId?: string // Note zu diesem Test eintragen (Fach, Titel, Datum werden übernommen)
}

/** "4,75" oder "4.75" → 4.75; ungültig → NaN */
function parseDecimal(text: string): number {
  return text.trim() === '' ? NaN : Number(text.trim().replace(',', '.'))
}

const WEIGHT_PRESETS = [0.5, 1, 2]

export function GradeEditor({ request, onClose }: { request: GradeRequest; onClose: () => void }) {
  const { grades, subjects, entries, entryById, gradesByEntry, online, saveGrade, deleteGrade, restoreGrade } = useData()
  const showToast = useToast()
  const existing = request.gradeId ? grades.find((g) => g.id === request.gradeId) : undefined
  const today = todayKey()
  // Ein Test, der erst nach heute ist, wird nicht übernommen (noch keine Note möglich)
  const requestedTest = request.entryId ? entryById.get(request.entryId) : undefined
  const fromTest = requestedTest && canGradeTest(requestedTest.date, today) ? requestedTest : undefined

  // Test ohne Fach: kein Fach vorgeben (sonst landete die Note still im ersten Fach) – man muss eines wählen
  const [subjectId, setSubjectId] = useState(
    existing?.subject_id ?? (fromTest ? (fromTest.subject_id ?? '') : (request.subjectId ?? subjects[0]?.id ?? '')),
  )
  const [entryId, setEntryId] = useState(existing?.entry_id ?? fromTest?.id ?? '')
  const [title, setTitle] = useState(existing?.title ?? fromTest?.title ?? '')
  const [date, setDate] = useState(existing?.date ?? fromTest?.date ?? today)

  // Tests dieses Fachs, die man verknüpfen kann: ab dem Testtag (Datum heute oder früher) und noch ohne (andere) Note –
  // oder für mehrere Noten erlaubt. Neueste zuerst.
  // Ein verknüpfter Test ohne Fach bleibt wählbar, auch wenn jetzt ein Fach gewählt ist.
  // Der bisher verknüpfte Test bleibt wählbar, auch wenn sein Datum inzwischen verschoben wurde oder er noch andere
  // Noten hat.
  const linkableTests = entries
    .filter((e) => e.category === 'test' && (e.subject_id === subjectId || (e.id === entryId && !e.subject_id)))
    .filter((e) => canGradeTest(e.date, today) || e.id === existing?.entry_id)
    .filter((e) => e.multi_grade || e.id === existing?.entry_id || !(gradesByEntry.get(e.id) ?? []).some((g) => g.id !== existing?.id))
    .sort((a, b) => b.date.localeCompare(a.date))

  /** Test gewählt → Titel und Datum vom Test übernehmen (lassen sich danach noch ändern). */
  function chooseTest(id: string) {
    setEntryId(id)
    const test = entryById.get(id)
    if (test) {
      setTitle(test.title)
      setDate(test.date)
    }
  }
  const [gradeText, setGradeText] = useState(existing ? formatGrade(existing.grade) : '')
  const [weightText, setWeightText] = useState(existing ? formatGrade(existing.weight) : '1')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Speichern geht auch offline (die Note wartet, bis wieder Internet da ist); Löschen nur online
  const readOnly = saving
  // Geöffnet für etwas Bestehendes, das inzwischen weg ist (z. B. auf einem anderen Gerät gelöscht):
  // nicht still neu anlegen.
  const [openedExisting] = useState(() => Boolean(existing))
  const gone = openedExisting && !existing

  function validate(): string | null {
    if (!subjectId) return 'Bitte wähle ein Fach.'
    if (!title.trim()) return 'Bitte gib einen Titel ein (z. B. „Test Erster Weltkrieg“).'
    const grade = parseDecimal(gradeText)
    if (Number.isNaN(grade) || grade < 1 || grade > 6) return 'Die Note muss zwischen 1 und 6 liegen.'
    const weight = parseDecimal(weightText)
    if (Number.isNaN(weight) || weight <= 0 || weight > 100) return 'Die Gewichtung muss grösser als 0 sein.'
    const test = entryId ? entryById.get(entryId) : undefined
    if (test && entryId !== existing?.entry_id && !canGradeTest(test.date, today))
      return `Der Test „${test.title}“ ist erst am ${formatDate(test.date)} – eine Note gibt es erst ab dem Testtag.`
    return null
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault()
    if (gone) return
    const problem = validate()
    if (problem) return setError(problem)
    setSaving(true)
    setError(null)
    try {
      await saveGrade(existing?.id ?? null, {
        subject_id: subjectId,
        title: title.trim(),
        date,
        grade: parseDecimal(gradeText),
        weight: parseDecimal(weightText),
        entry_id: entryId || null,
      })
      onClose()
    } catch (err) {
      setError((err as Error).message)
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!existing) return
    setSaving(true)
    try {
      await deleteGrade(existing.id)
      onClose()
      showToast({
        message: `Note „${existing.title}“ gelöscht`,
        action: { label: 'Rückgängig', run: () => restoreGrade(existing) },
      })
    } catch (err) {
      setError((err as Error).message)
      setSaving(false)
    }
  }

  return (
    <Modal
      title={existing || gone ? 'Note bearbeiten' : 'Neue Note'}
      eyebrow={subjects.find((s) => s.id === subjectId)?.name ?? 'Noten'}
      icon="award"
      onClose={onClose}
      busy={saving}
      footer={
        <>
          {existing && (
            <button type="button" className="btn-danger" onClick={handleDelete} disabled={readOnly || !online}>
              Löschen
            </button>
          )}
          <div className="flex-1" />
          <button type="button" className="btn-secondary" onClick={onClose} disabled={saving}>
            Abbrechen
          </button>
          <button type="submit" form="grade-form" className="btn-primary" disabled={readOnly || gone}>
            {saving ? 'Speichert …' : 'Speichern'}
          </button>
        </>
      }
    >
      {gone && (
        <p role="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-900 dark:bg-red-950 dark:text-red-200">
          Diese Note wurde inzwischen gelöscht (z. B. auf einem anderen Gerät). Speichern geht nicht mehr – schliesse das Formular.
        </p>
      )}
      {!online && (
        <p className="mb-4 rounded-xl bg-amber-100 p-3 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200">
          Offline – die Note wird gespeichert, sobald du wieder online bist. Löschen geht nur mit Internet.
        </p>
      )}

      <form id="grade-form" onSubmit={handleSave} className="space-y-4">
        <input
          id="g-title"
          className="input-title"
          aria-label="Titel"
          value={title}
          disabled={readOnly}
          placeholder="Titel, z. B. Test Erster Weltkrieg"
          autoFocus={!existing}
          onChange={(e) => setTitle(e.target.value)}
        />

        {/* Die Note gross – das Wichtigste im Formular */}
        <div className="field-group flex items-center gap-4">
          <div className="min-w-0 flex-1">
            <label className="label" htmlFor="g-grade">Note (1–6)</label>
            <input
              id="g-grade"
              className="num w-full border-0 bg-transparent p-0 text-[56px]! outline-none placeholder:text-(--line)"
              inputMode="decimal" // iPad: Zahlentastatur mit Komma
              placeholder="4.5"
              value={gradeText}
              disabled={readOnly}
              onChange={(e) => setGradeText(e.target.value)}
            />
          </div>
          {Number.isFinite(parseDecimal(gradeText)) && parseDecimal(gradeText) >= 1 && parseDecimal(gradeText) <= 6 && (
            <span className={`grade-badge rounded-(--r-ctl) px-3 py-1.5 text-sm font-bold ${gradeClass(parseDecimal(gradeText))}`}>
              {gradeLabel(parseDecimal(gradeText))}
            </span>
          )}
        </div>

        <div>
          <span className="label">Gewichtung</span>
          <div className="flex gap-2">
            {WEIGHT_PRESETS.map((w) => (
              <button
                key={w}
                type="button"
                className="choice choice-sm flex-1"
                aria-pressed={parseDecimal(weightText) === w}
                disabled={readOnly}
                onClick={() => setWeightText(String(w))}
              >
                {w === 0.5 ? '½×' : `${w}×`}
              </button>
            ))}
            <input
              id="g-weight"
              className="input w-20! text-center"
              inputMode="decimal"
              aria-label="Gewichtung (frei)"
              value={weightText}
              disabled={readOnly}
              onChange={(e) => setWeightText(e.target.value)}
            />
          </div>
        </div>

        <div className="field-group grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="g-subject">Fach</label>
            <select
              id="g-subject"
              className="input"
              value={subjectId}
              disabled={readOnly}
              onChange={(e) => {
                setSubjectId(e.target.value)
                // ein Test gehört immer zu genau einem Fach (ein Test ohne Fach darf bleiben)
                if (entryById.get(entryId)?.subject_id) setEntryId('')
              }}
            >
              {!subjectId && (
                <option value="" disabled>
                  – Fach wählen –
                </option>
              )}
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="g-date">Datum</label>
            <input
              id="g-date"
              type="date"
              className="input"
              value={date}
              disabled={readOnly}
              onChange={(e) => e.target.value && setDate(e.target.value)}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="g-entry">Test verknüpfen (optional)</label>
            {requestedTest && !fromTest && !existing && (
              <p className="mb-1 rounded-xl bg-amber-100 p-2 text-xs text-amber-900 dark:bg-amber-950 dark:text-amber-200">
                „{requestedTest.title}“ ist erst am {formatDate(requestedTest.date)} – verknüpfen geht erst ab dem Testtag.
              </p>
            )}
            <select
              id="g-entry"
              className="input"
              value={entryId}
              disabled={readOnly}
              onChange={(e) => chooseTest(e.target.value)}
            >
              <option value="">– kein Test –</option>
              {linkableTests.map((t) => (
                <option key={t.id} value={t.id}>
                  {formatDate(t.date)} · {t.title}
                  {t.multi_grade && ` · mehrere Noten (${(gradesByEntry.get(t.id) ?? []).filter((g) => g.id !== existing?.id).length} bisher)`}
                </option>
              ))}
            </select>
            {linkableTests.length === 0 && (
              <p className="muted mt-1 text-xs">Für dieses Fach gibt es keinen Test bis heute ohne Note im Kalender.</p>
            )}
          </div>
        </div>

        {error && (
          <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
            {error}
          </p>
        )}
      </form>
    </Modal>
  )
}
