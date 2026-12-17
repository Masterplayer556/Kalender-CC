-- =====================================================================
-- Kalender: nur freigeschaltete Konten
-- Ausführen im Supabase-Dashboard → SQL Editor → "New query" → Run (nach 014_realtime.sql),
-- oder auf GitHub: Actions → "Migrationen prüfen" → Run workflow → 015_members.sql.
--
-- Das Supabase-Projekt erlaubt Registrierungen und anonyme Gäste (eine andere App braucht das).
-- Bisher konnte sich deshalb jeder ein Konto anlegen und den Kalender benutzen: fremde Einträge sah
-- er nie, aber er konnte Tabellen und den Datei-Speicher (50 MB pro Datei) füllen und den
-- Datenverkehr verbrauchen. Ab jetzt dürfen nur Konten in kalender.members etwas lesen, speichern
-- oder hochladen – wie im Noten-Tracker (noten_tracker.members).
--
-- Freischalten (im SQL Editor):  insert into kalender.members (user_id) values ('<uuid aus auth.users>');
-- =====================================================================

-- Eigenes Schema: wird nicht über die API angeboten, die Tabelle ist nur für die Regeln da
create schema if not exists kalender;
revoke all on schema kalender from public, anon;
grant usage on schema kalender to authenticated, service_role;

create table kalender.members (
  user_id  uuid primary key references auth.users (id) on delete cascade,
  added_at timestamptz not null default now()
);

alter table kalender.members enable row level security;

-- Jeder darf nur nachschauen, ob er selbst freigeschaltet ist. Eintragen geht nur im SQL Editor.
create policy "Eigene Freischaltung lesen" on kalender.members
  for select to authenticated
  using (user_id = (select auth.uid()));

revoke all on kalender.members from public, anon, authenticated;
grant select on kalender.members to authenticated;
grant all on kalender.members to service_role;

-- Zusätzliche Regel (restrictive = muss IMMER zusätzlich zu "nur eigene Zeilen" erfüllt sein):
-- freigeschaltet und kein anonymer Gast.
do $$
declare t text;
begin
  foreach t in array array['subjects', 'grades', 'entries', 'study_blocks', 'attachments', 'periods', 'bm_ratings', 'user_prefs']
  loop
    execute format($f$
      create policy "Nur freigeschaltete Konten" on public.%I
        as restrictive for all to authenticated
        using ((select exists (select 1 from kalender.members m where m.user_id = (select auth.uid()))))
        with check ((select exists (select 1 from kalender.members m where m.user_id = (select auth.uid()))))
    $f$, t);
  end loop;
end $$;

-- Datei-Speicher: Anhänge nur für freigeschaltete Konten (andere Buckets anderer Apps bleiben unberührt)
create policy "Anhänge nur für freigeschaltete Konten" on storage.objects
  as restrictive for all to authenticated
  using (bucket_id <> 'attachments' or (select exists (select 1 from kalender.members m where m.user_id = (select auth.uid()))))
  with check (bucket_id <> 'attachments' or (select exists (select 1 from kalender.members m where m.user_id = (select auth.uid()))));

-- Wer den Kalender schon benutzt, bleibt freigeschaltet (anonyme Gäste nie)
insert into kalender.members (user_id)
select distinct d.user_id
from (
  select user_id from public.subjects
  union select user_id from public.entries
  union select user_id from public.grades
  union select user_id from public.user_prefs
) d
join auth.users u on u.id = d.user_id
where not coalesce((to_jsonb(u) ->> 'is_anonymous')::boolean, false)
on conflict do nothing;
