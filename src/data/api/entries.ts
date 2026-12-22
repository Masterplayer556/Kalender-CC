// Einträge und Lernzeiten: speichern (Migration 012: in einem Schritt), löschen, wiederherstellen, abhaken.

import { supabase } from '../../lib/supabase'
import { localToIso, timeToMinutes } from '../../lib/dates'
import type { BlockRow } from '../../lib/outbox'
import { addAttachment, deleteAttachments } from './attachments'
import type { Attachment, Entry, EntryInput, PendingAttachment, StudyBlock, StudyBlockInput } from '../../types'

/** Ergebnis von save_entry: gespeichert, Eintrag gibt es nicht mehr, Server-Stand ist neuer */
export type SaveResult = 'saved' | 'gone' | 'stale'

const GONE_MESSAGE = 'Diesen Eintrag gibt es nicht mehr – er wurde wohl auf einem anderen Gerät gelöscht.'

/** Lernzeiten aus dem Formular als Zeilen (neue bekommen hier ihre id) */
export function blockRows(blocks: StudyBlockInput[]): BlockRow[] {
  return blocks.map((b) => {
    const starts_at = localToIso(b.date, b.start)
    let ends_at = localToIso(b.date, b.end)
    // In der Nacht der Zeitumstellung gibt es 02:00–02:59 nicht: 02:00 wird 03:00, und 02:00–03:00 hätte
    // keine Dauer mehr (danach liesse sich der Eintrag nicht mehr speichern). Dann die Dauer behalten.
    if (Date.parse(ends_at) <= Date.parse(starts_at)) {
      ends_at = new Date(Date.parse(starts_at) + (timeToMinutes(b.end) - timeToMinutes(b.start)) * 60_000).toISOString()
    }
    return { id: b.id ?? crypto.randomUUID(), starts_at, ends_at, done: b.done, ...(b.doneChanged ? { done_changed: true } : {}) }
  })
}

/**
 * Speichert einen Eintrag samt Lernzeiten und Anhängen.
 * - Lernzeiten: neue werden angelegt, geänderte aktualisiert, die in removedBlockIds gelöscht.
 * - Anhänge: neue Dateien werden hochgeladen, neue Links gespeichert, die in attachments.removed gelöscht.
 * Gelöscht wird nur, was im Formular entfernt wurde: Bearbeitet ein anderes Gerät denselben Eintrag und
 * fügt etwas hinzu, bleibt das stehen.
 *
 * Eintrag und Lernzeiten speichert die Datenbank-Funktion save_entry (Migration 012) in einem Schritt:
 * Reisst die Verbindung ab, ist entweder alles oder nichts gespeichert. Anhänge folgen danach.
 * Alle ids kommen vom Gerät und es wird mit upsert geschrieben: Ein erneuter Versuch legt nichts doppelt an.
 */
export async function saveEntry(
  target: { id: string; create: boolean },
  input: EntryInput,
  blocks: StudyBlockInput[],
  removedBlockIds: string[],
  attachments: { added: PendingAttachment[]; removed: Attachment[] } = { added: [], removed: [] },
): Promise<string> {
  const keptIds = new Set(blocks.map((b) => b.id).filter(Boolean))
  const removed = removedBlockIds.filter((bid) => !keptIds.has(bid))
  const result = await saveEntryRows(target, input, blockRows(blocks), removed)
  if (result === 'gone') throw new Error(GONE_MESSAGE)

  // Anhänge
  if (attachments.removed.length) await deleteAttachments(attachments.removed)
  for (const a of attachments.added) await addAttachment(target.id, a)

  return target.id
}

/**
 * Eintrag und Lernzeiten speichern (ohne Anhänge). changedAt (ISO): bei offline gemachten Änderungen –
 * ist der Eintrag auf dem Server neuer, bleibt er stehen ('stale', siehe lib/outbox.ts). Fehlt Migration 012, wird in mehreren
 * Schritten gespeichert (wie früher).
 */
export async function saveEntryRows(
  target: { id: string; create: boolean },
  input: EntryInput,
  rows: BlockRow[],
  removedBlockIds: string[],
  changedAt?: string,
): Promise<SaveResult> {
  const { data, error } = await supabase.rpc('save_entry', {
    p_id: target.id,
    p_create: target.create,
    p_entry: input,
    p_blocks: rows,
    p_removed_block_ids: removedBlockIds,
    p_changed_at: changedAt ?? null,
  })
  // PGRST202 = Funktion unbekannt: 012_save_entry.sql noch nicht ausgeführt
  if (error?.code === 'PGRST202') return saveEntryInSteps(target, input, rows, removedBlockIds)
  if (error) throw error
  return data as SaveResult
}

/** Früherer Weg ohne save_entry: mehrere Anfragen nacheinander (nicht atomar). */
async function saveEntryInSteps(
  target: { id: string; create: boolean },
  input: EntryInput,
  rows: BlockRow[],
  removed: string[],
): Promise<SaveResult> {
  // 1. Eintrag speichern (neu: upsert mit der vorab vergebenen id)
  const write = (row: Partial<EntryInput>) =>
    (target.create
      ? supabase.from('entries').upsert({ id: target.id, ...row })
      : supabase.from('entries').update(row).eq('id', target.id)
    )
      .select('id')
      .single()
  let { data, error } = await write(input)
  // PGRST204 = Spalte unbekannt: 007_multi_grade_tests.sql noch nicht ausgeführt → ohne den Haken speichern
  if (error?.code === 'PGRST204' && /multi_grade/.test(error.message) && !input.multi_grade) {
    const { multi_grade: _, ...rest } = input
    ;({ data, error } = await write(rest))
  }
  // PGRST116 = keine Zeile getroffen: Der Eintrag wurde inzwischen gelöscht (z. B. auf einem anderen Gerät)
  if (!target.create && (error?.code === 'PGRST116' || (!error && !data))) return 'gone'
  if (error || !data) throw error ?? new Error('Der Eintrag konnte nicht gespeichert werden.')

  // 2. Im Formular entfernte Lernzeiten löschen
  if (removed.length) {
    const { error: delError } = await supabase.from('study_blocks').delete().in('id', removed)
    if (delError) throw delError
  }

  // 3. Bestehende aktualisieren, neue anlegen
  if (rows.length) {
    const { error: upError } = await supabase.from('study_blocks').upsert(rows.map(({ id, starts_at, ends_at, done }) => ({ id, starts_at, ends_at, done, entry_id: target.id })))
    if (upError) throw upError
  }
  return 'saved'
}

export async function deleteEntry(id: string): Promise<void> {
  // Die Lernzeiten löscht die Datenbank automatisch mit (on delete cascade).
  const { error } = await supabase.from('entries').delete().eq('id', id)
  if (error) throw error
}

/**
 * Stellt einen gelöschten Eintrag samt Lernzeiten wieder her ("Rückgängig").
 * Gleiche ids wie vorher, damit z. B. eine spätere Verknüpfung (Noten, .ics) wieder passt.
 * Alles in einem Schritt (Datenbank-Funktion restore_entry, Migration 017): Bricht die Verbindung ab, ist
 * der Eintrag entweder ganz zurück oder gar nicht – nie ohne seine Lernzeiten oder Anhänge.
 */
export async function restoreEntry(
  entry: Entry,
  blocks: StudyBlock[],
  attachments: Attachment[] = [],
  linkedGradeIds: string[] = [],
): Promise<void> {
  // Mehrere Noten, aber «für mehrere Noten» ist aus: einschalten, sonst liessen sie sich nicht mehr verknüpfen
  if (linkedGradeIds.length > 1) entry = { ...entry, multi_grade: true }
  const { error } = await supabase.rpc('restore_entry', {
    p_entry: {
      id: entry.id,
      title: entry.title,
      category: entry.category,
      subject_id: entry.subject_id,
      date: entry.date,
      end_date: entry.end_date ?? null,
      start_time: entry.start_time,
      end_time: entry.end_time,
      notes: entry.notes,
      done: entry.done,
      multi_grade: entry.multi_grade ?? false,
      created_at: entry.created_at,
    },
    p_blocks: blocks.map((b) => ({ id: b.id, starts_at: b.starts_at, ends_at: b.ends_at, done: b.done })),
    p_attachments: attachments.map(({ id, kind, name, url, storage_path, size, mime, created_at }) => ({
      id, kind, name, url, storage_path, size, mime, created_at,
    })),
    p_grade_ids: linkedGradeIds,
  })
  // PGRST202 = Funktion unbekannt: 017_restore_entry.sql noch nicht ausgeführt → wie bisher Schritt für Schritt
  if (error?.code === 'PGRST202') return restoreEntryInSteps(entry, blocks, attachments, linkedGradeIds)
  if (error) throw error
}

/** Früherer Weg ohne restore_entry: mehrere Anfragen nacheinander (nicht atomar). */
async function restoreEntryInSteps(
  entry: Entry,
  blocks: StudyBlock[],
  attachments: Attachment[],
  linkedGradeIds: string[],
): Promise<void> {
  const row = {
    id: entry.id,
    title: entry.title,
    category: entry.category,
    subject_id: entry.subject_id,
    date: entry.date,
    end_date: entry.end_date ?? null,
    start_time: entry.start_time,
    end_time: entry.end_time,
    notes: entry.notes,
    done: entry.done,
    ...(entry.multi_grade ? { multi_grade: true } : {}),
    created_at: entry.created_at,
  }
  let { error } = await supabase.from('entries').insert(row)
  // 23503 = Fremdschlüssel fehlt: Das Fach wurde inzwischen gelöscht → ohne Fach wiederherstellen
  if (error?.code === '23503') ({ error } = await supabase.from('entries').insert({ ...row, subject_id: null }))
  if (error) throw error

  if (blocks.length) {
    const { error: blockError } = await supabase.from('study_blocks').insert(
      blocks.map((b) => ({ id: b.id, entry_id: b.entry_id, starts_at: b.starts_at, ends_at: b.ends_at, done: b.done })),
    )
    if (blockError) throw blockError
  }

  // Anhänge: Die Dateien liegen noch im Speicher (sie werden erst nach dem Rückgängig-Fenster gelöscht)
  if (attachments.length) {
    const { error: attError } = await supabase.from('attachments').insert(
      attachments.map(({ id, entry_id, kind, name, url, storage_path, size, mime, created_at }) => ({
        id, entry_id, kind, name, url, storage_path, size, mime, created_at,
      })),
    )
    if (attError) throw attError
  }

  // Verknüpfte Noten wieder mit dem Test verbinden (beim Löschen wurde entry_id auf null gesetzt)
  if (linkedGradeIds.length) {
    const { error: gradeError } = await supabase.from('grades').update({ entry_id: entry.id }).in('id', linkedGradeIds)
    if (gradeError) throw gradeError
  }
}

export async function setEntryDone(id: string, done: boolean): Promise<void> {
  const { error } = await supabase.from('entries').update({ done }).eq('id', id)
  if (error) throw error
}

export async function setBlockDone(id: string, done: boolean): Promise<void> {
  const { error } = await supabase.from('study_blocks').update({ done }).eq('id', id)
  if (error) throw error
}

/**
 * Offline gemachten Haken nachsenden: nur, wenn es die Zeile noch gibt und sie auf dem Server nicht nach
 * `notAfter` geändert wurde (lib/outbox.ts). false = entfallen (gelöscht oder auf dem Server neuer).
 */
export async function setDoneIfUnchanged(table: 'entries' | 'study_blocks', id: string, done: boolean, notAfter: string): Promise<boolean> {
  const run = (check: boolean) => {
    let q = supabase.from(table).update({ done }).eq('id', id)
    if (check) q = q.lte('updated_at', notAfter)
    return q.select('id')
  }
  let { data, error } = await run(true)
  // 42703 = Spalte unbekannt: Lernzeiten ohne updated_at (013_study_blocks_updated_at.sql fehlt) → ohne Prüfung
  if (error?.code === '42703') ({ data, error } = await run(false))
  if (error) throw error
  if ((data ?? []).length > 0) return true
  // Nichts geändert: Steht der Haken auf dem Server schon so? Dann kam ein früherer Versuch an (nur die
  // Antwort ging unterwegs verloren) – kein Konflikt.
  const { data: row, error: readError } = await supabase.from(table).select('done').eq('id', id).maybeSingle()
  if (readError) throw readError
  return (row as { done: boolean } | null)?.done === done
}

/** Aktueller Stand (updated_at) einer Zeile auf dem Server; undefined, wenn es sie (oder die Spalte, 013) nicht gibt */
export async function rowUpdatedAt(table: 'entries' | 'study_blocks', id: string): Promise<string | undefined> {
  const { data, error } = await supabase.from(table).select('updated_at').eq('id', id).maybeSingle()
  if (error && error.code !== '42703') throw error
  return (data as { updated_at: string } | null)?.updated_at
}

/**
 * Haben der Eintrag und seine Lernzeiten auf dem Server schon genau diesen Stand? (Eine Offline-Speicherung kam an, nur die Antwort
 * ging verloren – beim nächsten Versuch hiesse es sonst «auf einem anderen Gerät geändert».)
 */
export async function entryMatches(id: string, input: EntryInput, blocks: BlockRow[], removedBlockIds: string[]): Promise<boolean> {
  const { data, error } = await supabase
    .from('entries')
    .select('title, category, subject_id, date, end_date, start_time, end_time, notes, done, multi_grade')
    .eq('id', id)
    .maybeSingle()
  if (error) throw error
  if (!data) return false
  const row = data as Record<keyof EntryInput, unknown>
  const time = (t: unknown) => (typeof t === 'string' ? t.slice(0, 5) : t) // Server: "08:00:00"
  const same = (Object.keys(row) as (keyof EntryInput)[]).every((k) =>
    k === 'start_time' || k === 'end_time' ? time(row[k]) === time(input[k] ?? null) : (row[k] ?? null) === (input[k] ?? null),
  )
  if (!same || blocks.length + removedBlockIds.length === 0) return same
  // Auch die Lernzeiten müssen angekommen sein: Sonst ginge eine offline hinzugefügte oder verschobene still verloren
  const { data: rows, error: blockError } = await supabase.from('study_blocks').select('id, starts_at, ends_at, done').eq('entry_id', id)
  if (blockError) throw blockError
  const saved = new Map((rows as BlockRow[]).map((b) => [b.id, b]))
  const at = (iso: string) => Date.parse(iso) // Server und Gerät schreiben denselben Zeitpunkt verschieden
  return (
    !removedBlockIds.some((bid) => saved.has(bid)) &&
    blocks.every((b) => {
      const s = saved.get(b.id)
      return !!s && at(s.starts_at) === at(b.starts_at) && at(s.ends_at) === at(b.ends_at) && (!b.done_changed || s.done === b.done)
    })
  )
}
