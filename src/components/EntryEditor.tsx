// Dialog "Neuer Eintrag" / "Eintrag bearbeiten".

import { useRef, useState, type FormEvent } from 'react'
import { useData } from '../data/DataProvider'
import { CATEGORIES, CATEGORY_KEYS, NO_SUBJECT_COLOR, blockTerms } from '../lib/categories'
import { addDays, blockEndTime, daysBetween, endTimeOf, formatTime, isoToLocal, timeToMinutes, todayKey, type DateKey } from '../lib/dates'
import { canGradeTest, formatGrade, gradeClass } from '../lib/grades'
import { shiftOpenBlocks } from '../lib/studyBlocks'
import type { Attachment, Category, PendingAttachment, StudyBlockInput } from '../types'
import { AttachmentsEditor } from './AttachmentsEditor'
import type { GradeRequest } from './GradeEditor'
import { Icon } from './Icon'
import { Modal } from './Modal'
import { useToast } from './Toast'
import { StudyBlocksEditor } from './StudyBlocksEditor'
import { TimeInput } from './TimeInput'

/** Was beim Öffnen des Editors bekannt ist. */
export interface EditorRequest {
  entryId?: string // bestehenden Eintrag bearbeiten
  date?: DateKey // vorausgefüllt (z. B. angetippter Tag)
  time?: string // vorausgefüllt (z. B. angetippte Uhrzeit im Raster)
}

export function EntryEditor({
  request,
  onClose,
  onOpenGrade,
}: {
  request: EditorRequest
  onClose: () => void
  onOpenGrade: (req: GradeRequest) => void // öffnet das Noten-Formular über diesem Dialog
}) {
  const {
    entryById,
    blocksByEntry,
    attachmentsByEntry,
    gradesByEntry,
    subjects,
    online,
    saveEntry,
    deleteEntry,
    restoreEntry,
    purgeAttachmentFiles,
  } = useData()
  const showToast = useToast()
  const existing = request.entryId ? entryById.get(request.entryId) : undefined
  // Nach "Duplizieren" zeigt das Formular eine Kopie, die als neuer Eintrag gespeichert wird.
  const [isCopy, setIsCopy] = useState(false)
  const editingId = existing && !isCopy ? existing.id : null
  // Geöffnet für einen bestehenden Eintrag, der inzwischen weg ist (z. B. auf einem anderen Gerät gelöscht):
  // Das Formular darf ihn dann nicht still als neuen Eintrag wieder anlegen.
  const [openedExisting] = useState(() => Boolean(existing))
  const gone = openedExisting && !existing
  // id eines neuen Eintrags (bzw. der Kopie) steht schon vor dem Speichern fest: Schlägt das Speichern
  // halb fehl und man tippt nochmals auf "Speichern", entsteht kein zweiter Eintrag.
  const [newId, setNewId] = useState(() => crypto.randomUUID())

  // Formularzustand – mit den bestehenden Werten bzw. sinnvollen Vorgaben gefüllt
  const initialStart = existing?.start_time ? formatTime(existing.start_time) : (request.time ?? '08:00')
  const [title, setTitle] = useState(existing?.title ?? '')
  const [category, setCategory] = useState<Category>(existing?.category ?? 'test')
  const [subjectId, setSubjectId] = useState(existing?.subject_id ?? '')
  const [date, setDate] = useState<DateKey>(existing?.date ?? request.date ?? todayKey())
  const [hasTime, setHasTime] = useState(Boolean(existing ? existing.start_time : request.time))
  // Mehrtägig (nur bei Events): dann ganztägig, mit letztem Tag
  const [multiDay, setMultiDay] = useState(Boolean(existing?.end_date))
  const [endDate, setEndDate] = useState<DateKey>(existing?.end_date ?? addDays(existing?.date ?? request.date ?? todayKey(), 2))
  const isMultiDay = category === 'event' && multiDay
  const [start, setStart] = useState(initialStart)
  const [end, setEnd] = useState(
    existing?.end_time ? formatTime(existing.end_time) : endTimeOf(timeToMinutes(initialStart) + 60),
  )
  const [notes, setNotes] = useState(existing?.notes ?? '')
  const [done, setDone] = useState(existing?.done ?? false)
  // Test darf mit mehreren Noten verknüpft werden (bleibt dann in der Auswahl beim Noten-Formular)
  const [multiGrade, setMultiGrade] = useState(existing?.multi_grade ?? false)
  const [blocks, setBlocks] = useState<StudyBlockInput[]>(() =>
    (existing ? (blocksByEntry.get(existing.id) ?? []) : []).map((b) => {
      const s = isoToLocal(b.starts_at)
      return { id: b.id, date: s.date, start: s.time, end: blockEndTime(b.starts_at, b.ends_at), done: b.done }
    }),
  )
  // Stand beim Öffnen: Nur was davon im Formular entfernt wird, löscht das Speichern. Was ein anderes Gerät
  // inzwischen hinzugefügt hat (kommt beim Neuladen im Hintergrund dazu), bleibt stehen.
  const [openedBlockIds] = useState(() => blocks.flatMap((b) => (b.id ? [b.id] : [])))
  // Haken der Lernzeiten beim Öffnen: Nur ein im Formular geänderter wird gespeichert, sonst bleibt der Stand des
  // Servers (vielleicht hat ihn inzwischen ein anderes Gerät gesetzt).
  const openedDone = useRef(new Map(blocks.map((b) => [b.id, b.done])))
  const [savedAttachments] = useState<Attachment[]>(() => (existing ? (attachmentsByEntry.get(existing.id) ?? []) : []))
  // ids, die ein (fehlgeschlagener) Speicherversuch schon angelegt haben kann
  const attempted = useRef(new Set<string>())
  const [keptAttachments, setKeptAttachments] = useState<Attachment[]>(savedAttachments)
  const [pendingAttachments, setPendingAttachments] = useState<PendingAttachment[]>([])
  const linkedGrades = editingId ? (gradesByEntry.get(editingId) ?? []) : []
  // Eine Note gibt es erst ab dem Testtag (gespeichertes Datum heute oder früher)
  const testOver = !!existing && canGradeTest(existing.date, todayKey())
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Offline geht alles ausser Anhänge, Löschen und Duplizieren (wird später nachgeschickt, lib/outbox.ts)
  const readOnly = saving

  // Um so viele Tage wurde der Termin in diesem Formular verschoben, ohne dass die Lernzeiten mitkamen
  const [unshiftedDays, setUnshiftedDays] = useState(0)
  const openBlockCount = blocks.filter((b) => !b.done).length

  /** Erster Tag verschoben: Bei mehrtägigen bleibt die Dauer gleich, das Ende wandert mit. */
  function changeDate(next: DateKey) {
    if (endDate > date) setEndDate(addDays(next, daysBetween(date, endDate)))
    setUnshiftedDays(unshiftedDays + daysBetween(date, next))
    setDate(next)
  }

  /** Offene Lernzeiten um dieselbe Anzahl Tage verschieben wie den Termin. */
  function shiftBlocks() {
    setBlocks(shiftOpenBlocks(blocks, unshiftedDays))
    setUnshiftedDays(0)
  }

  /** Prüft die Eingaben; gibt eine Fehlermeldung zurück oder null. */
  function validate(): string | null {
    if (!title.trim()) return 'Bitte gib einen Titel ein.'
    if (!date) return 'Bitte wähle ein Datum.'
    if (isMultiDay && endDate <= date) return 'Der letzte Tag muss nach dem ersten liegen.'
    if (!isMultiDay && hasTime && timeToMinutes(end) <= timeToMinutes(start)) return 'Die Endzeit muss nach der Startzeit liegen.'
    if (blocks.some((b) => timeToMinutes(b.end) <= timeToMinutes(b.start)))
      return `Bei einer ${blockTerms(category).one} liegt das Ende vor dem Start.`
    return null
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault()
    if (gone) return
    const problem = validate()
    if (problem) return setError(problem)
    setSaving(true)
    setError(null)
    // Neue Lernzeiten bekommen jetzt ihre id – ein zweiter Versuch legt sie dann nicht doppelt an
    const savedBlocks = blocks.map((b) => (b.id ? b : { ...b, id: crypto.randomUUID() }))
    setBlocks(savedBlocks)
    const targetId = editingId ?? newId
    const has = (list: { id?: string }[], id: string) => list.some((x) => x.id === id)
    // Entfernt = beim Öffnen vorhanden (bzw. von einem früheren Versuch angelegt) und jetzt nicht mehr in der Liste
    const removedBlockIds = [...(isCopy ? [] : openedBlockIds), ...attempted.current].filter((id) => !has(savedBlocks, id))
    // Vergleich über die id, nicht über das Objekt: Lädt die App im Hintergrund neu, sind es neue Objekte.
    // Beim Duplizieren gehören die gespeicherten Anhänge dem Original – nichts davon löschen.
    const attemptedAttachments = (attachmentsByEntry.get(targetId) ?? []).filter((a) => attempted.current.has(a.id))
    const removedAttachments = [...(isCopy ? [] : savedAttachments), ...attemptedAttachments].filter(
      (a, i, list) => list.findIndex((x) => x.id === a.id) === i && !has(keptAttachments, a.id) && !has(pendingAttachments, a.id),
    )
    for (const x of [...savedBlocks, ...pendingAttachments]) attempted.current.add(x.id!)
    const sentBlocks = savedBlocks.map((b) => ({ ...b, doneChanged: openedDone.current.get(b.id) !== b.done }))
    // Scheitert der Versuch erst nach dem Speichern der Lernzeiten (Anhang), gilt der Stand beim Öffnen nicht mehr
    for (const b of sentBlocks) if (b.doneChanged) openedDone.current.delete(b.id)
    try {
      await saveEntry(
        { id: targetId, create: !editingId },
        {
          title: title.trim(),
          category,
          subject_id: subjectId || null,
          date,
          end_date: isMultiDay ? endDate : null,
          start_time: hasTime && !isMultiDay ? start : null,
          end_time: hasTime && !isMultiDay ? end : null,
          notes: notes.trim() || null,
          done,
          multi_grade: category === 'test' && multiGrade,
        },
        sentBlocks,
        removedBlockIds,
        { added: pendingAttachments, removed: removedAttachments },
      )
      onClose()
    } catch (err) {
      setError((err as Error).message)
      setSaving(false)
    }
  }

  /** Löscht sofort und bietet einige Sekunden lang "Rückgängig" an (statt vorher nachzufragen). */
  async function handleDelete() {
    if (!existing) return
    // Gespeicherten Stand merken, damit "Rückgängig" ihn wiederherstellen kann
    const savedBlocks = blocksByEntry.get(existing.id) ?? []
    const liveAttachments = attachmentsByEntry.get(existing.id) ?? savedAttachments // samt denen anderer Geräte
    const gradeIds = linkedGrades.map((g) => g.id)
    setSaving(true)
    try {
      await deleteEntry(existing.id)
      onClose()
      showToast({
        message: `„${existing.title}“ gelöscht`,
        action: { label: 'Rückgängig', run: () => restoreEntry(existing, savedBlocks, liveAttachments, gradeIds) },
        // Erst wenn "Rückgängig" nicht mehr möglich ist, die Dateien wirklich aus dem Speicher löschen
        onExpire: () => void purgeAttachmentFiles(liveAttachments),
      })
    } catch (err) {
      setError((err as Error).message)
      setSaving(false)
    }
  }

  /** Formular in eine Kopie verwandeln: gleiche Angaben, aber neu, offen, ohne Lernzeiten und Dateien.
   *  Links werden übernommen (sie kosten keinen Speicher). */
  function handleDuplicate() {
    setIsCopy(true)
    setNewId(crypto.randomUUID())
    attempted.current = new Set() // frühere Versuche betreffen das Original, nicht die Kopie
    setDone(false)
    setBlocks([])
    setUnshiftedDays(0)
    setPendingAttachments([
      ...keptAttachments
        .filter((a) => a.kind === 'link')
        .map((a) => ({ id: crypto.randomUUID(), kind: 'link' as const, url: a.url!, name: a.name })),
      ...pendingAttachments.filter((p) => p.kind === 'link').map((p) => ({ ...p, id: crypto.randomUUID() })),
    ])
    setKeptAttachments([])
    setError(null)
  }

  const uploading = saving && pendingAttachments.some((p) => p.kind === 'file')

  return (
    <Modal
      title={isCopy ? 'Kopie bearbeiten' : existing || gone ? 'Eintrag bearbeiten' : 'Neuer Eintrag'}
      eyebrow={[CATEGORIES[category].label, subjects.find((s) => s.id === subjectId)?.name].filter(Boolean).join(' · ')}
      icon={CATEGORIES[category].icon}
      wide
      onClose={onClose}
      busy={saving}
      footer={
        <>
          {editingId && (
            <>
              <button type="button" className="btn-danger" onClick={handleDelete} disabled={readOnly || !online}>
                Löschen
              </button>
              <button type="button" className="btn-secondary" onClick={handleDuplicate} disabled={readOnly || !online}>
                Duplizieren
              </button>
            </>
          )}
          <div className="flex-1" />
          <button type="button" className="btn-secondary" onClick={onClose} disabled={saving}>
            Abbrechen
          </button>
          <button type="submit" form="entry-form" className="btn-primary" disabled={readOnly || gone}>
            {uploading ? 'Lädt hoch …' : saving ? 'Speichert …' : 'Speichern'}
          </button>
        </>
      }
    >
      {!online && (
        <p className="mb-4 rounded-xl bg-amber-100 p-3 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200">
          Offline – deine Änderungen werden gespeichert, sobald du wieder online bist. Anhänge, Löschen und Duplizieren
          gehen nur mit Internet.
        </p>
      )}
      {gone && (
        <p role="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-900 dark:bg-red-950 dark:text-red-200">
          Dieser Eintrag wurde inzwischen gelöscht (z. B. auf einem anderen Gerät). Speichern geht nicht mehr – schliesse das Formular.
        </p>
      )}
      {isCopy && (
        <p className="mb-4 rounded-xl bg-blue-50 p-3 text-sm text-blue-900 dark:bg-blue-950 dark:text-blue-200">
          Das ist eine Kopie. Passe z. B. Titel und Datum an und tippe auf „Speichern“. {blockTerms(category).many} und Dateien werden
          nicht übernommen (Links schon), das Original bleibt unverändert.
        </p>
      )}

      <form id="entry-form" onSubmit={handleSave} className="space-y-4">
        <input
          id="title"
          className="input-title"
          aria-label="Titel"
          value={title}
          disabled={readOnly}
          placeholder="Titel, z. B. Test Erster Weltkrieg"
          autoFocus={!existing}
          onChange={(e) => setTitle(e.target.value)}
        />

        <div role="group" aria-label="Kategorie" className="grid grid-cols-4 gap-2">
          {CATEGORY_KEYS.map((c) => (
            <button key={c} type="button" className="choice" aria-pressed={category === c} disabled={readOnly} onClick={() => setCategory(c)}>
              <Icon name={CATEGORIES[c].icon} className="h-6 w-6" strokeWidth={2.2} />
              {CATEGORIES[c].label}
            </button>
          ))}
        </div>

        <div className="field-group space-y-4">
          <div>
            <span className="label">Fach</span>
            <div role="group" aria-label="Fach" className="flex flex-wrap gap-2">
              {[{ id: '', name: 'kein Fach', color: NO_SUBJECT_COLOR }, ...subjects].map((s) => {
                const active = subjectId === s.id
                return (
                  <button
                    key={s.id || 'kein'}
                    type="button"
                    className="chip min-h-10 font-semibold"
                    aria-pressed={active}
                    disabled={readOnly}
                    style={
                      active
                        ? { background: `color-mix(in srgb, ${s.color} 22%, var(--surface))`, borderColor: s.color, color: 'var(--ink)' }
                        : { borderColor: 'var(--line)' }
                    }
                    onClick={() => setSubjectId(s.id)}
                  >
                    <span className="h-3 w-3 rounded-full" style={{ background: s.color }} />
                    {s.name}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="date">{isMultiDay ? 'Von' : 'Datum'}</label>
              <input
                id="date"
                type="date"
                className="input"
                value={date}
                disabled={readOnly}
                onChange={(e) => e.target.value && changeDate(e.target.value)}
              />
            </div>
            {isMultiDay && (
              <div>
                <label className="label" htmlFor="end-date">Bis (inklusive)</label>
                <input
                  id="end-date"
                  type="date"
                  className="input"
                  value={endDate}
                  min={addDays(date, 1)}
                  disabled={readOnly}
                  onChange={(e) => e.target.value && setEndDate(e.target.value)}
                />
              </div>
            )}
          </div>

          {/* Termin verschoben, Lernzeiten noch am alten Ort → anbieten, sie mitzunehmen */}
          {unshiftedDays !== 0 && openBlockCount > 0 && (
            <div className="flex flex-wrap items-center gap-2 rounded-(--r-ctl) bg-(--surface-2) p-2.5 text-sm">
              <span className="min-w-0 flex-1 font-medium">
                Termin um {Math.abs(unshiftedDays)} {Math.abs(unshiftedDays) === 1 ? 'Tag' : 'Tage'} nach{' '}
                {unshiftedDays > 0 ? 'hinten' : 'vorne'} verschoben.
              </span>
              <button type="button" className="btn-surface ink-accent min-h-9! text-sm" disabled={readOnly} onClick={shiftBlocks}>
                {openBlockCount === 1 ? `Offene ${blockTerms(category).one}` : `${openBlockCount} offene ${blockTerms(category).many}`} mitverschieben
              </button>
            </div>
          )}

          {category === 'event' && (
            <label className="toggle-row">
              <span className="flex-1">
                mehrtägig
                {isMultiDay && endDate > date && (
                  <span className="muted ml-1 text-sm font-medium">· {daysBetween(date, endDate) + 1} Tage, ganztägig</span>
                )}
              </span>
              <input type="checkbox" className="switch" checked={multiDay} disabled={readOnly} onChange={(e) => setMultiDay(e.target.checked)} />
            </label>
          )}

          <div className={isMultiDay ? 'hidden' : ''}>
            <label className="toggle-row">
              <span className="flex-1">mit Uhrzeit</span>
              <input type="checkbox" className="switch" checked={hasTime} disabled={readOnly} onChange={(e) => setHasTime(e.target.checked)} />
            </label>
            {hasTime && (
              <div className="flex flex-wrap items-center gap-2">
                <TimeInput label="Von" value={start} disabled={readOnly} onChange={setStart} />
                <span className="muted">bis</span>
                <TimeInput label="Bis" value={end} disabled={readOnly} onChange={setEnd} endOfDay />
              </div>
            )}
          </div>
        </div>

        <div className="field-group">
          <label className="label" htmlFor="notes">Notizen</label>
          <textarea
            id="notes"
            className="input min-h-24 py-2"
            value={notes}
            disabled={readOnly}
            placeholder="z. B. Seiten 34–52, Lernziele 1–8"
            onChange={(e) => setNotes(e.target.value)}
          />
          <label className="toggle-row mt-2">
            <span className="flex-1">erledigt</span>
            <input type="checkbox" className="switch" checked={done} disabled={readOnly} onChange={(e) => setDone(e.target.checked)} />
          </label>
          {category === 'test' && (
            <label className="toggle-row">
              <span className="flex-1">
                für mehrere Noten
                <span className="muted block text-xs font-medium">bleibt beim Note-Eintragen in der Test-Auswahl, auch wenn er schon eine Note hat</span>
              </span>
              <input
                type="checkbox"
                className="switch"
                checked={multiGrade}
                // Mit mehreren Noten nicht mehr ausschaltbar (einschalten geht)
                disabled={readOnly || (multiGrade && linkedGrades.length > 1)}
                title={multiGrade && linkedGrades.length > 1 ? 'Dieser Test hat schon mehrere Noten' : undefined}
                onChange={(e) => setMultiGrade(e.target.checked)}
              />
            </label>
          )}
        </div>

        {/* Note: nur bei gespeicherten Tests (eine Note braucht einen bestehenden Eintrag) */}
        {editingId && category === 'test' && (
          <section className="field-group flex flex-wrap items-center gap-3">
            <h3 className="flex items-center gap-2 font-bold"><Icon name="award" className="ink-accent h-5 w-5" /> Note</h3>
            {linkedGrades.length === 1 && !multiGrade ? (
              <>
                <span className={`${gradeClass(linkedGrades[0].grade)} rounded-lg px-2 py-0.5 text-lg font-bold tabular-nums`}>
                  {formatGrade(linkedGrades[0].grade)}
                </span>
                {linkedGrades[0].weight !== 1 && <span className="text-sm text-slate-500">zählt {formatGrade(linkedGrades[0].weight)}×</span>}
                <div className="flex-1" />
                <button type="button" className="btn-secondary" onClick={() => onOpenGrade({ gradeId: linkedGrades[0].id })}>
                  Note bearbeiten
                </button>
              </>
            ) : linkedGrades.length > 0 ? (
              <>
                <div className="flex-1" />
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={!multiGrade || !existing?.multi_grade || !testOver}
                  title={!testOver ? 'Erst ab dem Testtag' : multiGrade && !existing?.multi_grade ? 'Zuerst speichern' : undefined}
                  onClick={() => onOpenGrade({ entryId: editingId })}
                >
                  <Icon name="plus" className="h-4 w-4" /> weitere Note
                </button>
                <ul className="w-full divide-y divide-(--line)">
                  {linkedGrades.map((g) => (
                    <li key={g.id}>
                      <button
                        type="button"
                        className="flex min-h-11 w-full items-center gap-3 py-1 text-left"
                        onClick={() => onOpenGrade({ gradeId: g.id })}
                      >
                        <span className="min-w-0 flex-1 truncate font-medium">{g.title}</span>
                        {g.weight !== 1 && <span className="muted text-xs">{formatGrade(g.weight)}×</span>}
                        <span className={`${gradeClass(g.grade)} rounded-lg px-2 py-0.5 font-bold tabular-nums`}>{formatGrade(g.grade)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <>
                <span className="text-sm text-slate-500">{testOver ? 'noch keine' : 'erst ab dem Testtag'}</span>
                <div className="flex-1" />
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={!testOver}
                  onClick={() => onOpenGrade({ entryId: editingId })}
                >
                  Note eintragen
                </button>
              </>
            )}
          </section>
        )}

        <StudyBlocksEditor blocks={blocks} onChange={setBlocks} entryDate={date} category={category} disabled={readOnly} />

        <AttachmentsEditor
          kept={keptAttachments}
          pending={pendingAttachments}
          onChangeKept={setKeptAttachments}
          onChangePending={setPendingAttachments}
          disabled={readOnly || !online}
        />

        {error && (
          <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
            {error}
          </p>
        )}
      </form>
    </Modal>
  )
}
