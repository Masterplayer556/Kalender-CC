-- =====================================================================
-- Kalender: "Rückgängig" nach dem Löschen eines Eintrags in einem Schritt
-- Ausführen im Supabase-Dashboard → SQL Editor → "New query" → Run (nach 016),
-- oder auf GitHub: Actions → "Migrationen prüfen" → Run workflow → 017_restore_entry.sql.
--
-- Bisher stellte die App einen gelöschten Eintrag mit bis zu vier Anfragen wieder her (Eintrag, Lernzeiten,
-- Anhänge, Verknüpfung der Noten). Riss die Verbindung dazwischen ab, war er nur halb zurück – ohne
-- Lernzeiten oder Anhänge, und ein zweites "Rückgängig" scheiterte am schon vorhandenen Eintrag.
-- Diese Funktion erledigt alles in einer Transaktion: ganz oder gar nicht. Ein zweiter Versuch nach
-- einem Erfolg ändert nichts mehr (vorhandene Zeilen bleiben).
--
-- security invoker: Die RLS-Regeln (nur eigene Zeilen, nur freigeschaltete Konten) gelten unverändert.
-- =====================================================================

create or replace function public.restore_entry(
  p_entry jsonb,
  p_blocks jsonb default '[]'::jsonb,
  p_attachments jsonb default '[]'::jsonb,
  p_grade_ids uuid[] default '{}'::uuid[]
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  r public.entries;
begin
  r := jsonb_populate_record(null::public.entries, p_entry);

  -- Das Fach wurde inzwischen gelöscht → ohne Fach wiederherstellen
  if r.subject_id is not null and not exists (select 1 from public.subjects s where s.id = r.subject_id) then
    r.subject_id := null;
  end if;

  insert into public.entries (id, title, category, subject_id, date, end_date, start_time, end_time, notes, done, multi_grade, created_at)
  values (r.id, r.title, r.category, r.subject_id, r.date, r.end_date, r.start_time, r.end_time, r.notes,
          coalesce(r.done, false), coalesce(r.multi_grade, false), coalesce(r.created_at, now()))
  on conflict (id) do nothing;

  insert into public.study_blocks (id, entry_id, starts_at, ends_at, done)
  select b.id, r.id, b.starts_at, b.ends_at, coalesce(b.done, false)
  from jsonb_to_recordset(coalesce(p_blocks, '[]'::jsonb)) as b (id uuid, starts_at timestamptz, ends_at timestamptz, done boolean)
  on conflict (id) do nothing;

  insert into public.attachments (id, entry_id, kind, name, url, storage_path, size, mime, created_at)
  select a.id, r.id, a.kind, a.name, a.url, a.storage_path, a.size, a.mime, coalesce(a.created_at, now())
  from jsonb_to_recordset(coalesce(p_attachments, '[]'::jsonb))
    as a (id uuid, kind text, name text, url text, storage_path text, size bigint, mime text, created_at timestamptz)
  on conflict (id) do nothing;

  -- Verknüpfte Noten wieder mit dem Test verbinden (beim Löschen wurde entry_id auf null gesetzt)
  if coalesce(array_length(p_grade_ids, 1), 0) > 0 then
    update public.grades g set entry_id = r.id where g.id = any (p_grade_ids);
  end if;
end;
$$;

-- Nur angemeldete Benutzer (Supabase gibt neuen Funktionen sonst automatisch allen das Ausführungsrecht)
revoke all on function public.restore_entry(jsonb, jsonb, jsonb, uuid[]) from public, anon;
grant execute on function public.restore_entry(jsonb, jsonb, jsonb, uuid[]) to authenticated;
