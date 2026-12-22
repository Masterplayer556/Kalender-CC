-- =====================================================================
-- Kalender: Im Formular geänderte Lernzeit-Haken speichern
-- Ausführen im Supabase-Dashboard → SQL Editor → "New query" → Run (nach 017_restore_entry.sql),
-- oder auf GitHub: Actions → "Migrationen prüfen" → Run workflow → 018_save_entry_block_done_changed.sql.
--
-- Seit 016 liess save_entry den Haken «erledigt» bestehender Lernzeiten immer stehen. Das Formular hat aber
-- pro Lernzeit einen Haken: Was man dort änderte, ging still verloren. Neu markiert die App einen geänderten
-- Haken mit "done_changed": true in p_blocks; nur dann wird er übernommen. Ohne Markierung (auch von der
-- alten App-Version) bleibt der Haken wie bei 016, ein anderswo gesetzter also erhalten.
-- Ausserdem werden nur noch wirklich geänderte Lernzeiten geschrieben: Vorher bekamen bei jedem Speichern alle
-- ein neues updated_at, und ein offline gesetzter Haken galt danach fälschlich als überholt. Sonst wie 016
-- (gleiche Parameter).
-- =====================================================================

create or replace function public.save_entry(
  p_id uuid,
  p_create boolean,
  p_entry jsonb,
  p_blocks jsonb default '[]'::jsonb,
  p_removed_block_ids uuid[] default '{}'::uuid[],
  p_changed_at timestamptz default null
)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  r public.entries;
  server_updated timestamptz;
begin
  r := jsonb_populate_record(null::public.entries, p_entry);

  if p_create then
    -- Neuer Eintrag mit der auf dem Gerät vergebenen id. Ein zweiter Versuch (z. B. nach Netzabbruch)
    -- legt nichts doppelt an, sondern überschreibt den ersten.
    insert into public.entries (id, title, category, subject_id, date, end_date, start_time, end_time, notes, done, multi_grade)
    values (p_id, r.title, r.category, r.subject_id, r.date, r.end_date, r.start_time, r.end_time, r.notes,
            coalesce(r.done, false), coalesce(r.multi_grade, false))
    on conflict (id) do update set
      title = excluded.title, category = excluded.category, subject_id = excluded.subject_id,
      date = excluded.date, end_date = excluded.end_date, start_time = excluded.start_time,
      end_time = excluded.end_time, notes = excluded.notes, done = excluded.done,
      multi_grade = excluded.multi_grade;
  else
    select e.updated_at into server_updated from public.entries e where e.id = p_id for update;
    if not found then
      return 'gone';
    end if;
    if p_changed_at is not null and server_updated > p_changed_at then
      return 'stale';
    end if;
    update public.entries set
      title = r.title, category = r.category, subject_id = r.subject_id, date = r.date,
      end_date = r.end_date, start_time = r.start_time, end_time = r.end_time, notes = r.notes,
      done = coalesce(r.done, false), multi_grade = coalesce(r.multi_grade, false)
    where id = p_id;
  end if;

  -- Im Formular entfernte Lernzeiten löschen (nur die dieses Eintrags)
  if coalesce(array_length(p_removed_block_ids, 1), 0) > 0 then
    delete from public.study_blocks b where b.entry_id = p_id and b.id = any (p_removed_block_ids);
  end if;

  -- Bestehende Lernzeiten: nur schreiben, was sich ändert. Den Haken «erledigt» nur übernehmen, wenn er im
  -- Formular geändert wurde (done_changed) – sonst bleibt er, wie er auf dem Server ist.
  update public.study_blocks s set
    starts_at = b.starts_at, ends_at = b.ends_at,
    done = case when b.done_changed then coalesce(b.done, false) else s.done end
  from jsonb_to_recordset(coalesce(p_blocks, '[]'::jsonb))
    as b (id uuid, starts_at timestamptz, ends_at timestamptz, done boolean, done_changed boolean)
  where s.id = b.id and s.entry_id = p_id
    and (s.starts_at is distinct from b.starts_at or s.ends_at is distinct from b.ends_at
         or (b.done_changed and s.done is distinct from coalesce(b.done, false)));

  -- Neue anlegen
  insert into public.study_blocks (id, entry_id, starts_at, ends_at, done)
  select b.id, p_id, b.starts_at, b.ends_at, coalesce(b.done, false)
  from jsonb_to_recordset(coalesce(p_blocks, '[]'::jsonb)) as b (id uuid, starts_at timestamptz, ends_at timestamptz, done boolean)
  on conflict (id) do nothing;

  return 'saved';
end;
$$;

-- Nur angemeldete Benutzer (Supabase gibt neuen Funktionen sonst automatisch allen das Ausführungsrecht)
revoke all on function public.save_entry(uuid, boolean, jsonb, jsonb, uuid[], timestamptz) from public, anon;
grant execute on function public.save_entry(uuid, boolean, jsonb, jsonb, uuid[], timestamptz) to authenticated;
