-- =====================================================================
-- Kalender: Tests mit mehreren Noten bleiben bedienbar, auch ohne «für mehrere Noten»
-- Ausführen im Supabase-Dashboard → SQL Editor → "New query" → Run (nach 018),
-- oder auf GitHub: Actions → "Migrationen prüfen" → Run workflow → 019_multi_grade_existing.sql.
--
-- Hat ein Test schon mehrere Noten und wird «für mehrere Noten» ausgeschaltet, scheiterte danach jede Änderung
-- an diesen Noten und auch "Rückgängig" nach dem Löschen des Tests (grades_entry_unique).
-- 1. grades_entry_check (007) prüft nur noch, wenn eine Note neu mit einem Test verknüpft wird.
-- 2. restore_entry (017) schaltet «für mehrere Noten» ein, wenn mehrere Noten zurückkommen. Sonst wie 017
--    (gleiche Parameter).
-- Bestehende Daten bleiben unverändert.
-- =====================================================================

create or replace function public.grades_entry_check()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- Verknüpfung unverändert (z. B. nur die Note korrigiert): nichts zu prüfen
  if tg_op = 'UPDATE' and new.entry_id is not distinct from old.entry_id then
    return new;
  end if;
  if new.entry_id is not null
     and not coalesce((select e.multi_grade from public.entries e where e.id = new.entry_id), false)
     and exists (select 1 from public.grades g where g.entry_id = new.entry_id and g.id <> new.id) then
    raise exception 'grades_entry_unique: Dieser Test hat schon eine Note' using errcode = '23505';
  end if;
  return new;
end;
$$;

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

  -- Mehrere Noten verknüpft, der Test erlaubt aber nur eine (Schalter später ausgeschaltet)? Dann «für mehrere
  -- Noten» einschalten – sonst scheiterte unten die Verknüpfung und damit das ganze "Rückgängig".
  if (select count(*) from public.grades g where g.id = any (p_grade_ids)) > 1 then
    r.multi_grade := true;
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
