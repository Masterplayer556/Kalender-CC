-- =====================================================================
-- Nur für die Prüfung in CI (.github/workflows/migrations.yml), NICHT in Supabase ausführen!
-- Läuft nach allen Migrationen und bricht mit einer Fehlermeldung ab, wenn eine Regel verletzt ist.
-- =====================================================================

-- 1. Jede Tabelle in public hat RLS ("nur eigene Zeilen")
do $$
declare t text;
begin
  for t in select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
           where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity
  loop
    raise exception 'Tabelle public.% hat kein RLS', t;
  end loop;
end $$;

-- 2. Anonyme Besucher (anon) dürfen an keiner Tabelle etwas – Supabase gibt neuen Tabellen sonst alle Rechte
do $$
declare r record;
begin
  for r in select table_name, privilege_type from information_schema.role_table_grants
           where grantee = 'anon' and table_schema = 'public'
  loop
    raise exception 'anon hat % auf public.% (fehlt revoke in der Migration?)', r.privilege_type, r.table_name;
  end loop;
end $$;

-- 3. Angemeldete nur select/insert/update/delete – kein TRUNCATE (umgeht RLS), TRIGGER, REFERENCES
do $$
declare r record;
begin
  for r in select table_name, privilege_type from information_schema.role_table_grants
           where grantee = 'authenticated' and table_schema = 'public'
             and privilege_type not in ('SELECT', 'INSERT', 'UPDATE', 'DELETE')
  loop
    raise exception 'authenticated hat % auf public.% (siehe 011_revoke_truncate.sql)', r.privilege_type, r.table_name;
  end loop;
end $$;

-- 4. Aufrufbare Funktionen (keine Trigger-Funktionen): nicht für anon, und security invoker (RLS gilt)
do $$
declare f record;
begin
  for f in select p.oid, p.proname, p.prosecdef from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.prorettype <> 'trigger'::regtype
             and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e') -- nicht aus Erweiterungen
  loop
    if has_function_privilege('anon', f.oid, 'execute') then
      raise exception 'anon darf public.%() ausführen (fehlt revoke in der Migration?)', f.proname;
    end if;
    if f.prosecdef then
      raise exception 'public.%() ist security definer – RLS würde umgangen', f.proname;
    end if;
  end loop;
end $$;

-- 5. Alle Tabellen sind in der Realtime-Publication (014_realtime.sql)
do $$
declare t text;
begin
  for t in select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
           where n.nspname = 'public' and c.relkind = 'r'
             and not exists (select 1 from pg_publication_tables p
                             where p.pubname = 'supabase_realtime' and p.schemaname = 'public' and p.tablename = c.relname)
  loop
    raise exception 'Tabelle public.% fehlt in der Realtime-Publication', t;
  end loop;
end $$;

-- 6. save_entry (012) funktioniert und RLS gilt: Benutzer B sieht und ändert die Einträge von A nicht
begin;
insert into auth.users values ('00000000-0000-0000-0000-00000000000a'), ('00000000-0000-0000-0000-00000000000b'), ('00000000-0000-0000-0000-00000000000c');
-- a und b sind freigeschaltet (015_members.sql), c nicht
insert into kalender.members (user_id) values ('00000000-0000-0000-0000-00000000000a'), ('00000000-0000-0000-0000-00000000000b');
-- Wie bei Supabase dürfen Angemeldete Dateien anlegen; was erlaubt ist, entscheiden die Regeln (RLS)
grant select, insert, update, delete on storage.objects to authenticated;
insert into storage.buckets (id, name) values ('attachments', 'attachments') on conflict do nothing;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', true);
do $$
declare res text; block_row tid;
begin
  res := public.save_entry('10000000-0000-0000-0000-000000000001', true,
    '{"title":"Test","category":"test","date":"2026-12-01","done":false}',
    '[{"id":"20000000-0000-0000-0000-000000000001","starts_at":"2026-11-30T16:00:00Z","ends_at":"2026-11-30T17:00:00Z","done":false}]');
  if res <> 'saved' then raise exception 'save_entry neu: %', res; end if;
  -- Erneuter Versuch legt nichts doppelt an
  res := public.save_entry('10000000-0000-0000-0000-000000000001', true,
    '{"title":"Test","category":"test","date":"2026-12-01","done":false}',
    '[{"id":"20000000-0000-0000-0000-000000000001","starts_at":"2026-11-30T16:00:00Z","ends_at":"2026-11-30T17:00:00Z","done":false}]');
  if (select count(*) from public.study_blocks) <> 1 then raise exception 'save_entry legt Lernzeiten doppelt an'; end if;
  -- Server neuer als die Offline-Änderung → stale
  res := public.save_entry('10000000-0000-0000-0000-000000000001', false, '{"title":"Alt","category":"test","date":"2026-12-01"}', '[]', '{}', now() - interval '1 hour');
  if res <> 'stale' then raise exception 'save_entry stale erwartet, war %', res; end if;
  -- Ein anderes Gerät hakt die Lernzeit ab; das Formular kennt sie noch offen und speichert (016)
  update public.study_blocks set done = true where id = '20000000-0000-0000-0000-000000000001';
  res := public.save_entry('10000000-0000-0000-0000-000000000001', false, '{"title":"Neu","category":"test","date":"2026-12-01"}',
    '[{"id":"20000000-0000-0000-0000-000000000001","starts_at":"2026-11-30T17:00:00Z","ends_at":"2026-11-30T18:00:00Z","done":false}]');
  if not (select done from public.study_blocks where id = '20000000-0000-0000-0000-000000000001') then
    raise exception 'save_entry macht den Haken einer Lernzeit rückgängig';
  end if;
  if (select starts_at from public.study_blocks where id = '20000000-0000-0000-0000-000000000001') <> '2026-11-30T17:00:00Z' then
    raise exception 'save_entry verschiebt die Lernzeit nicht';
  end if;
  -- Im Formular geänderter Haken (done_changed) wird übernommen, in beide Richtungen (018)
  res := public.save_entry('10000000-0000-0000-0000-000000000001', false, '{"title":"Neu","category":"test","date":"2026-12-01"}',
    '[{"id":"20000000-0000-0000-0000-000000000001","starts_at":"2026-11-30T17:00:00Z","ends_at":"2026-11-30T18:00:00Z","done":false,"done_changed":true}]');
  if (select done from public.study_blocks where id = '20000000-0000-0000-0000-000000000001') then
    raise exception 'save_entry entfernt den im Formular entfernten Haken nicht';
  end if;
  res := public.save_entry('10000000-0000-0000-0000-000000000001', false, '{"title":"Neu","category":"test","date":"2026-12-01"}',
    '[{"id":"20000000-0000-0000-0000-000000000001","starts_at":"2026-11-30T17:00:00Z","ends_at":"2026-11-30T18:00:00Z","done":true,"done_changed":true}]');
  if not (select done from public.study_blocks where id = '20000000-0000-0000-0000-000000000001') then
    raise exception 'save_entry speichert den im Formular gesetzten Haken nicht';
  end if;
  -- Unveränderte Lernzeiten schreibt save_entry nicht (018): sonst gälte ein offline gesetzter Haken als überholt.
  -- (updated_at ist innerhalb einer Transaktion immer gleich, ctid zeigt, ob die Zeile neu geschrieben wurde)
  select b.ctid into block_row from public.study_blocks b where b.id = '20000000-0000-0000-0000-000000000001';
  res := public.save_entry('10000000-0000-0000-0000-000000000001', false, '{"title":"Neuer Titel","category":"test","date":"2026-12-01"}',
    '[{"id":"20000000-0000-0000-0000-000000000001","starts_at":"2026-11-30T17:00:00Z","ends_at":"2026-11-30T18:00:00Z","done":true}]');
  if (select b.ctid from public.study_blocks b where b.id = '20000000-0000-0000-0000-000000000001') <> block_row then
    raise exception 'save_entry schreibt unveränderte Lernzeiten';
  end if;
  -- restore_entry (017): Löschen und «Rückgängig» bringen Eintrag und Lernzeit in einem Schritt zurück,
  -- ein zweiter Versuch ändert nichts
  delete from public.entries where id = '10000000-0000-0000-0000-000000000001';
  perform public.restore_entry(
    '{"id":"10000000-0000-0000-0000-000000000001","title":"Neu","category":"test","date":"2026-12-01","done":false}',
    '[{"id":"20000000-0000-0000-0000-000000000001","starts_at":"2026-11-30T17:00:00Z","ends_at":"2026-11-30T18:00:00Z","done":true}]');
  perform public.restore_entry(
    '{"id":"10000000-0000-0000-0000-000000000001","title":"Neu","category":"test","date":"2026-12-01","done":false}',
    '[{"id":"20000000-0000-0000-0000-000000000001","starts_at":"2026-11-30T17:00:00Z","ends_at":"2026-11-30T18:00:00Z","done":true}]');
  if (select count(*) from public.entries) <> 1 or (select count(*) from public.study_blocks where done) <> 1 then
    raise exception 'restore_entry stellt Eintrag und Lernzeit nicht wieder her';
  end if;
  -- Test mit zwei Noten, «für mehrere Noten» später ausgeschaltet (019): Noten bleiben bearbeitbar, eine weitere
  -- lässt sich nicht verknüpfen, und Löschen + «Rückgängig» bringt den Test samt Verknüpfungen zurück
  insert into public.subjects (id, name) values ('30000000-0000-0000-0000-000000000001', 'Mathe');
  update public.entries set multi_grade = true where id = '10000000-0000-0000-0000-000000000001';
  insert into public.grades (id, subject_id, title, date, grade, weight, entry_id) values
    ('40000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000001', 'A', '2026-12-01', 5, 1, '10000000-0000-0000-0000-000000000001'),
    ('40000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000000001', 'B', '2026-12-01', 4, 1, '10000000-0000-0000-0000-000000000001'),
    ('40000000-0000-0000-0000-000000000003', '30000000-0000-0000-0000-000000000001', 'C', '2026-12-01', 3, 1, null);
  update public.entries set multi_grade = false where id = '10000000-0000-0000-0000-000000000001';
  update public.grades set grade = 5.5, entry_id = '10000000-0000-0000-0000-000000000001' where id = '40000000-0000-0000-0000-000000000001';
  begin
    update public.grades set entry_id = '10000000-0000-0000-0000-000000000001' where id = '40000000-0000-0000-0000-000000000003';
    raise exception 'Zweite Note zu einem Test ohne «für mehrere Noten» möglich';
  exception when unique_violation then null;
  end;
  delete from public.entries where id = '10000000-0000-0000-0000-000000000001';
  perform public.restore_entry(
    '{"id":"10000000-0000-0000-0000-000000000001","title":"Neu","category":"test","date":"2026-12-01","done":false,"multi_grade":false}',
    '[]', '[]', array['40000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000002']::uuid[]);
  if (select count(*) from public.grades where entry_id = '10000000-0000-0000-0000-000000000001') <> 2 then
    raise exception 'restore_entry verknüpft mehrere Noten nicht wieder';
  end if;
end $$;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', true);
do $$
begin
  if (select count(*) from public.entries) <> 0 then raise exception 'RLS: B sieht Einträge von A'; end if;
  if public.save_entry('10000000-0000-0000-0000-000000000001', false, '{"title":"Fremd","category":"test","date":"2026-12-01"}') <> 'gone' then
    raise exception 'RLS: B kann den Eintrag von A ändern';
  end if;
end $$;
-- 7. Nicht freigeschaltet (015_members.sql): c darf nichts anlegen, auch keine Datei – b schon
insert into storage.objects (bucket_id, name) values ('attachments', '00000000-0000-0000-0000-00000000000b/x/datei.pdf');
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000c', true);
do $$
begin
  begin
    insert into public.subjects (name) values ('Fremd');
    raise exception 'Nicht freigeschaltetes Konto kann Fächer anlegen';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into storage.objects (bucket_id, name) values ('attachments', '00000000-0000-0000-0000-00000000000c/x/datei.pdf');
    raise exception 'Nicht freigeschaltetes Konto kann Dateien hochladen';
  exception when insufficient_privilege then null;
  end;
end $$;
rollback;

select 'Alle Prüfungen bestanden' as ergebnis;
