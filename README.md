# 📅 Kalender-Tracker

Eine Kalender-App für **Tests, Aufgaben und Lernzeiten**. Sie läuft im Browser am Computer und als App auf dem iPad, und beide Geräte zeigen dieselben Einträge an.

## Was die App kann

- **Einträge** anlegen, bearbeiten und löschen: Titel, Kategorie (📝 Test / ✅ Aufgabe / 🎉 Event / 📌 Sonstiges), Fach, Datum, optional eine Uhrzeit, Notizen und ein Haken „erledigt“
- **Lernzeiten** pro Eintrag, beliebig viele (z. B. Mo 17–20 Uhr, Mi 16–18 Uhr). Sie erscheinen als gestreifte Blöcke „Lernen: …“ im Kalender.
  Schnellwahl „IVE (Di)“, „IVE (Do)“, „IVE (Fr)“ trägt die nächste IVE-Lektion in der Schule ein (Di 14:30–15:15, Do 13:40–14:25, Fr 11:10–11:55) – keine, die schon begonnen hat, und keine in Ferien, an freien Tagen oder im Lager; nochmals tippen nimmt die Woche danach.
- **Fächer** mit eigener Farbe (über das Etikett-Symbol oben rechts)
- **Events** (🎉) für Schulanlässe, Exkursionen, Aufführungen … Ohne Fach sind sie pink, und vergangene Events gelten nie als „überfällig“. Mit „mehrtägig“ dauert ein Event mehrere Tage (ganztägig) und erscheint im Monat als durchgehendes Band.
- **Ferien & freie Tage** (Etikett-Symbol oben rechts → „Ferien & freie Tage“): Zeiträume von–bis als 🏖️ Ferien, 🎈 Schulfrei oder 🎒 Lager & Reisen. Sie erscheinen als farbiges Band im Monat und oben in Woche/Tag. Die Heute-Übersicht zeigt einen Countdown bis zu den nächsten Ferien (in Tagen und Wochen, z. B. „45 = 6 Wochen und 3 Tage“) mit den verbleibenden Schultagen.
- **Ansichten:**
  - Monat (Woche beginnt am Montag)
  - Woche und Tag als Zeitraster von 0 bis 24 Uhr mit roter Linie für die aktuelle Uhrzeit
  - Liste „Als Nächstes“ mit Countdown und einer Gruppe „Überfällig“ für vergessene Aufgaben
- **Filter** nach Kategorie und Fach (Trichter-Symbol) sowie eine **Suche** in Titeln und Notizen
- Ein Tipp auf eine freie Stelle in der Wochen- oder Tagesansicht öffnet „Neuer Eintrag“ mit dieser Uhrzeit.
- Ein Tipp auf einen Lernblock öffnet ein kleines Menü zum **Abhaken**, ohne das ganze Formular.
- **Verschieben:** Änderst du das Datum eines Eintrags mit offenen Lernzeiten, bietet das Formular an, die offenen Lernzeiten um gleich viele Tage mitzuverschieben (erledigte bleiben stehen).
- **Duplizieren:** Im geöffneten Eintrag auf „Duplizieren“ tippen, z. B. für „Vokabeltest Unité 4“.
- **Rückgängig:** Nach dem Löschen bleibt ein paar Sekunden lang „Rückgängig“ eingeblendet.
- **Noten** (eigener Tab): Noten pro Fach mit Gewichtung, gewichteter Schnitt, Zeugnisnote (auf halbe Noten gerundet), Gesamtschnitt und Schuljahr-Auswahl (1. Schuljahr Aug–Jan, 2. Schuljahr Feb–Jul). Der **Notenrechner** sagt dir, welche Note du in der nächsten Prüfung brauchst – und, wenn im Kalender bis Schuljahresende noch mehrere Tests des Fachs ohne Note stehen, welche Note es in jedem davon braucht (z. B. „Noch 2 Tests → je mindestens 4.8 für eine 5“). Mit **„Was wäre, wenn …“** tippst du eine erwartete Note ein und siehst den neuen Schnitt und die neue Zeugnisnote. Frühere Tests trägst du einfach mit ihrem Datum ein.
- **Note ↔ Test:** Noten lassen sich mit einem Test aus dem Kalender verknüpfen. Im Test steht dann die Note, und vergangene Tests ohne Note erscheinen 30 Tage lang in der Liste unter „Note eintragen?“. Gibt ein Test mehrere Noten (z. B. Grammatik und Wortschatz), schalte im Test **„für mehrere Noten“** ein: Dann bleibt er in der Test-Auswahl beim Note-Eintragen, und im Test erscheinen alle verknüpften Noten.
- **Anhänge:** Dateien (Word, PowerPoint, PDF, Fotos … aus der Dateien-App, max. 50 MB) und Links (OneDrive, iCloud, Teams …) an jedem Eintrag, z. B. das Lernzielblatt zum Test.
- **Wischen:** In Monat, Woche und Tag nach links/rechts wischen, um den Zeitraum zu wechseln.
- **Navigation** mit vier Bereichen: **Heute · Kalender · Noten · Mehr**. Auf dem iPad als Leiste links, auf dem iPhone als Leiste unten, jeweils mit „+“ für neue Einträge. Im Kalender schaltest du oben zwischen Monat, Woche, Tag, Liste und Heatmap um.
- **Heute-Übersicht** (Startseite) in Kacheln: Countdown bis zum nächsten Test mit Lernfortschritt, **Tage bis zu den Ferien** mit den verbleibenden Schultagen, Notenschnitt mit Mini-Graph, Lernzeiten der Woche in Stunden (z. B. „2.5 von 4 h“, dazu ein Balken pro Fach), **„Noch diese Woche“** (offene Tests und Aufgaben von heute bis Sonntag – Erledigtes und Vergangenes zählt nicht mehr – sowie Überfälliges), „Dein Tag“ als Zeitstrahl (zum Abhaken) und „Als Nächstes“. Im iPad-Querformat steht „Heute“ zusätzlich als Seitenleiste neben dem Kalender.
- **Heatmap** (im Kalender): der Monat als „Belastung pro Tag“ – je kräftiger ein Tag, desto mehr steht an (Test = 2 Punkte, andere Einträge und Lernzeiten je 1). Die Zahl im Feld ist die Anzahl Einträge und Lernzeiten an diesem Tag (ein Test = 1). Mit **„Nur Offenes“** zählt Erledigtes nicht mit. Punkt = Test, gestrichelter Rand = Ferien, freie Tage oder Lager. Daneben: stressigste Woche, Monat in Zahlen und die Einträge des gewählten Tags (nochmals antippen öffnet den Tag).
- **Noten-Graphen:** Verlauf des Gesamtschnitts und pro Fach ein eigener Graph (Punkte = einzelne Noten, grösser = höheres Gewicht; Linie = laufender Schnitt; gestrichelt = Grenze 4). Ein Punkt öffnet die Note. Pro Fach und für den Gesamtschnitt lässt sich ein **Ziel** setzen (z. B. 5.5 im Zeugnis): Der Graph zeigt die Ziellinie, die Karte sagt, welche Note es in der nächsten Prüfung (bzw. in jedem der geplanten Tests) mindestens braucht (auf allen Geräten gleich).
- **BM-Einschätzung** (ganz unten im Noten-Tab): kleine Tabelle mit den Fächern Mathe, Deutsch, Franz und NMG (NT & RZG) nebeneinander und darunter je einem Feld für die **fachliche** und die **persönliche Kompetenz** (8 Felder). Jedes Feld ist **Ja**, **Nein** oder noch offen; nochmals tippen macht es wieder offen. **Ziel: 6 × Ja** – die Sektion zeigt, wie viele Ja noch fehlen, ob das Ziel noch erreichbar ist und den Vergleich mit dem letzten Schuljahr (▲/▼). Gespeichert pro Schuljahr (gleiche Auswahl wie oben bei den Noten) und auf allen Geräten gleich.
- **Design „Sunset“:** warm, farbige Kacheln mit feinen Sonnenringen, grosse Zahlen und kursive Akzente („Guten Morgen“, „Tage bis“). In der Kachel „Nächster Test“ steht eine Sonne mit Strahlen über dem Horizont und **sinkt, je näher der Test rückt** – kurz davor wird es Dämmerung mit ersten Sternen, am Testtag ist nur noch ein Rand zu sehen. Der Ferien-Countdown lässt eine kleine Sonne zu den Ferien wandern, „Dein Tag“ ist ein Zeitstrahl mit einer Markierung für **jetzt**, und „Noch diese Woche“ zeigt die Woche als Streifen. **Golden Hour:** Eine Stunde vor einer Lernzeit (und während sie läuft) leuchtet sie warm, auch in der Kachel „Lernplan“. Ist die **letzte Lernzeit eines Tests abgehakt**, geht zur Feier eine Sonne mit Funken auf. Der **Himmel im Hintergrund folgt der Tageszeit** (Morgen goldig, Abend rosa-violett, Nacht lila) und hat ein feines Filmkorn; dunkel kommen Sterne dazu.
- **Erscheinungsbild** (unter „Mehr“): **hell, dunkel oder automatisch** nach Systemeinstellung. Gilt auf allen Geräten. Zahlen zählen beim Öffnen hoch und einiges bewegt sich dezent; mit „Bewegung reduzieren“ in den Geräte-Einstellungen bleibt alles ruhig.
- **Einstellungen auf allen Geräten:** Notenziele, hell/dunkel, Filter, die zuletzt benutzte Kalender-Ansicht, das gewählte Noten-Schuljahr, „Erledigte anzeigen“ und „Nur Offenes“ in der Heatmap sind auf iPad, Handy und Computer gleich. Sie lassen sich auch offline ändern und werden hochgeladen, sobald wieder Internet da ist.
- **Sofort auf allen Geräten:** Sind iPad und iPhone gleichzeitig offen, erscheint eine Änderung auf dem einen Gerät nach etwa einer Sekunde auch auf dem anderen (Supabase Realtime). War die App länger als 30 Sekunden im Hintergrund, lädt sie beim Zurückkehren einmal alles neu.
- **Offline:** Die zuletzt geladenen Daten bleiben sichtbar. **Abhaken** (Einträge und Lernzeiten) sowie **Einträge und Noten anlegen und bearbeiten** (Einträge samt Lernzeiten) gehen auch ohne Internet: Die Änderung erscheint sofort und wird hochgeladen, sobald wieder Internet da ist (die Leiste oben zeigt, wie viele Änderungen noch warten). Wurde derselbe Eintrag inzwischen auf einem anderen Gerät gelöscht, bleibt er gelöscht; wurde er dort geändert, gewinnt die neuere Änderung. Bei Noten gewinnt die zuletzt gespeicherte Änderung. Anhänge, Löschen, Duplizieren, Fächer und Ferien brauchen weiterhin Internet.

---

## Einrichtung (einmalig)

### 1. Supabase-Projekt anlegen (Datenbank und Login)

1. Gehe auf **https://supabase.com** und klicke auf **Start your project**. Melde dich an, z. B. mit deinem GitHub-Konto.
2. Klicke auf **New project**.
   - **Name:** `kalender-tracker`
   - **Database Password:** auf **Generate a password** klicken und das Passwort sicher aufbewahren (die App braucht es nicht)
   - **Region:** `Central EU (Frankfurt)` oder die nächstgelegene Region
   - Klicke auf **Create new project** und warte etwa 1–2 Minuten.
3. **Tabellen anlegen:** Klicke links auf **SQL Editor** und dann auf **New query**. Öffne im Projektordner die Datei `supabase/migrations/001_init.sql`, kopiere den ganzen Inhalt in das Feld und klicke auf **Run**. Unten sollte „Success. No rows returned“ stehen.
   Danach dasselbe mit `supabase/migrations/002_grades.sql` (Noten): wieder **New query**, Inhalt einfügen, **Run**.
   Danach `supabase/migrations/003_links_and_files.sql` (Noten mit Tests verknüpfen, Anhänge und Datei-Speicher).
   Danach `supabase/migrations/004_events_and_periods.sql` (Kategorie „Event“, Ferien & freie Tage).
   Danach `supabase/migrations/005_multiday_events.sql` (Events über mehrere Tage).
   Danach `supabase/migrations/006_bm.sql` (BM-Einschätzung im Noten-Tab).
   Danach `supabase/migrations/007_multi_grade_tests.sql` (Tests für mehrere Noten).
   Danach `supabase/migrations/008_bm_yes_no.sql` (BM-Felder als Ja/Nein).
   Danach `supabase/migrations/009_user_prefs.sql` (Einstellungen wie Notenziele und hell/dunkel auf allen Geräten gleich).
   Danach `supabase/migrations/010_user_prefs_newer_wins.sql` (bei Einstellungen gewinnt die neuere Änderung, Notenziele pro Fach).
   Danach `supabase/migrations/011_revoke_truncate.sql` (entfernt überflüssige Rechte wie „ganze Tabelle leeren“).
   Danach `supabase/migrations/012_save_entry.sql` (Eintrag und Lernzeiten in einem Schritt speichern – nie mehr nur halb gespeichert).
   Danach `supabase/migrations/013_study_blocks_updated_at.sql` (Lernzeiten merken sich ihre letzte Änderung – für offline abgehakte Lernzeiten).
   Danach `supabase/migrations/014_realtime.sql` (Änderungen erscheinen sofort auf allen offenen Geräten).
   Danach `supabase/migrations/015_members.sql` (nur freigeschaltete Konten dürfen den Kalender benutzen; wer ihn schon benutzt, bleibt freigeschaltet). Ein neues Konto schaltest du im SQL Editor frei: `insert into kalender.members (user_id) values ('<id aus Authentication → Users>');`
   Danach `supabase/migrations/016_save_entry_keep_block_done.sql` (Speichern eines Eintrags macht keinen Lernzeit-Haken eines anderen Geräts mehr rückgängig).
   Danach `supabase/migrations/017_restore_entry.sql` («Rückgängig» nach dem Löschen holt Eintrag, Lernzeiten und Anhänge in einem Schritt zurück).
   Danach `supabase/migrations/018_save_entry_block_done_changed.sql` (im Formular geänderte Lernzeit-Haken werden gespeichert).
   Danach `supabase/migrations/019_multi_grade_existing.sql` (Tests mit mehreren Noten bleiben bearbeitbar, auch wenn „für mehrere Noten“ ausgeschaltet ist).
   **Schon eingerichtet?** Dann nur die neueren Dateien ausführen, die noch fehlen. Bestehende Daten bleiben erhalten.
4. **Schlüssel kopieren:** Klicke links unten auf **Project Settings** (Zahnrad) und dann auf **API Keys** bzw. **Data API**.
   - **Project URL** (z. B. `https://abcdefgh.supabase.co`)
   - **anon / public key**: Steht unter „Legacy API keys“ bzw. als **Publishable key** (`sb_publishable_…`). Beide funktionieren.
   - ⚠️ Den **service_role**- bzw. **secret**-Schlüssel **niemals** verwenden. Er umgeht alle Schutzregeln.

### 2. Login einstellen

1. Klicke links auf **Authentication** und dann auf **Sign In / Providers**. Prüfe, dass **Email** aktiviert ist.
2. **E-Mail-Bestätigung:** Unter **Email** steht **Confirm email**.
   - **An** (empfohlen): Nach der Registrierung kommt eine E-Mail mit Bestätigungslink.
   - **Aus**: Man ist sofort angemeldet. Für eine App, die nur du nutzt, ist das bequemer.
3. Klicke unter **Authentication** auf **URL Configuration**:
   - **Site URL:** `https://DEIN-GITHUB-NAME.github.io/REPO-NAME/`
   - Unter **Redirect URLs** auf **Add URL** klicken und zusätzlich `http://localhost:5173/kalender-tracker/` eintragen (für das Testen am Computer).
4. **Nachdem du dein Konto in der App erstellt hast:** Schalte unter **Sign In / Providers** die Option **Allow new users to sign up** aus. Dann kann sich niemand sonst registrieren.

### 3. Lokal starten (am Computer)

Voraussetzung: [Node.js](https://nodejs.org) (LTS) ist installiert.

1. Kopiere die Datei `.env.example` und nenne die Kopie `.env`. Trage dort die Project URL und den anon/publishable key ein.
2. Führe in einem Terminal im Projektordner aus:
   ```bash
   npm install
   npm run dev
   ```
3. Öffne **http://localhost:5173/kalender-tracker/** und erstelle über „Konto erstellen“ dein Konto.

Tests ausführen: `npm test` · Code prüfen (Lint): `npm run lint`

Die Tests decken die Logik in `src/lib/` ab und zusätzlich mit `@testing-library/react` einige Oberflächen-Teile (Eintrag-Formular, Lernzeit-Menü, Notenrechner) sowie das Offline-Speichern im DataProvider. Gelintet wird mit [oxlint](https://oxc.rs) (Einstellungen in `.oxlintrc.json`) – ESLint mit TypeScript-Regeln läuft mit TypeScript 7 noch nicht. Auf GitHub laufen Lint und Tests vor jedem Veröffentlichen sowie bei jedem Pull Request (Workflow „Prüfen“).

### 4. Auf GitHub Pages veröffentlichen

1. **Repository anlegen:** Gehe auf **https://github.com/new**.
   - **Repository name:** frei wählbar, z. B. `kalender-cc`. Erlaubt sind nur Buchstaben, Ziffern, `-`, `_` und `.`. Andere Zeichen (Leerzeichen, Klammern) ersetzt GitHub durch `-`. Merke dir den Namen genau so, wie GitHub ihn anzeigt: Er ist im Folgenden **REPO-NAME**.
   - **Public** wählen (GitHub Pages ist im kostenlosen Plan nur für öffentliche Repositorys verfügbar). Dein Code ist dann öffentlich, deine Einträge aber nicht: Die liegen geschützt in Supabase.
   - **Keine** README, .gitignore oder Lizenz hinzufügen. Klicke auf **Create repository**.
2. **Secrets eintragen:** Gehe im Repository auf **Settings**, dann **Secrets and variables** → **Actions** und klicke auf **New repository secret**. Lege diese zwei Secrets an:
   - Name `VITE_SUPABASE_URL`, Wert: deine Project URL
   - Name `VITE_SUPABASE_ANON_KEY`, Wert: dein anon/publishable key
3. **Pages aktivieren:** Gehe auf **Settings** → **Pages** und wähle unter **Build and deployment** bei **Source** den Eintrag **GitHub Actions**.
4. **Code hochladen** (im Terminal im Projektordner):
   ```bash
   git remote add origin https://github.com/DEIN-GITHUB-NAME/REPO-NAME.git
   git push -u origin main
   ```
   Beim ersten Mal öffnet sich ein Browserfenster für die Anmeldung bei GitHub.
5. Im Tab **Actions** siehst du den Workflow „Veröffentlichen“. Nach etwa 1–2 Minuten ist die App erreichbar unter
   **https://DEIN-GITHUB-NAME.github.io/REPO-NAME/**

Ab jetzt wird die App bei jedem `git push` automatisch neu veröffentlicht.

> Der Pfad der App richtet sich beim Veröffentlichen automatisch nach dem Repository-Namen. Du kannst das Repository also später umbenennen, ohne Code zu ändern (danach in Supabase die Site URL anpassen).

### 5. Auf dem iPad installieren

1. Öffne **Safari** (nicht Chrome) und rufe `https://DEIN-GITHUB-NAME.github.io/REPO-NAME/` auf.
2. Tippe oben auf das **Teilen**-Symbol (Quadrat mit Pfeil nach oben).
3. Wähle **Zum Home-Bildschirm** und tippe auf **Hinzufügen**.
4. Öffne die App über das neue Symbol und **melde dich einmal an**. Die installierte App hat einen eigenen Speicher, deshalb zählt eine Anmeldung in Safari dort nicht.

---

## Datenbank-Migrationen (neue Dateien in `supabase/migrations`)

**Automatisch geprüft:** Bei jeder Änderung an `supabase/` prüft der Workflow „Migrationen prüfen“ (`.github/workflows/migrations.yml`), dass alle Migrationen der Reihe nach fehlerfrei durchlaufen – gegen ein leeres Postgres, nicht gegen deine Daten – und dass die Regeln stimmen: RLS auf jeder Tabelle, keine Rechte für nicht angemeldete Besucher, kein „Tabelle leeren“, Funktionen ohne Sonderrechte, alle Tabellen in Realtime. Lokal geht das mit `DATABASE_URL=… scripts/check-migrations.sh` (nur mit einer leeren Test-Datenbank!).

**Anwenden** (eine neue Datei auf Supabase übertragen), drei Wege:
1. Wie bisher von Hand im Supabase-Dashboard → **SQL Editor** (siehe Einrichtung, Schritt 3).
2. Auf GitHub: **Actions** → „Migrationen prüfen“ → **Run workflow** → bei „Migration anwenden“ den Dateinamen eintragen (z. B. `015_beispiel.sql`). Der Workflow prüft zuerst alles und wendet dann genau diese Datei an – in einer Transaktion zusammen mit dem Eintrag in der Migrations-Historie. Ist sie schon eingetragen, passiert nichts.
3. Im Terminal: `SUPABASE_DB_URL='…' scripts/apply-migration.sh supabase/migrations/015_beispiel.sql` (`--status` zeigt, was schon eingetragen ist).

Für Weg 2 braucht es **ein Secret** (Settings → Secrets and variables → Actions → New repository secret):
- `SUPABASE_DB_URL`: im Supabase-Dashboard oben auf **Connect** → **Session pooler** → die Adresse kopieren und `[YOUR-PASSWORD]` durch das Datenbank-Passwort ersetzen (vergessen? Project Settings → Database → Reset database password). Die Session-Pooler-Adresse ist nötig, weil GitHub die direkte Verbindung (nur IPv6) nicht erreicht.
- Optional: Unter Settings → Environments ein Environment `supabase` anlegen und dort „Required reviewers“ setzen – dann wartet jedes Anwenden auf deine Freigabe.

**Warum nicht vollautomatisch mit `supabase db push`?** Dieses Supabase-Projekt teilt sich die Datenbank und die Migrations-Historie mit einer anderen App (Game-Bibliothek, eigenes Schema). `db push` erwartet, dass jeder Eintrag der Historie als Datei hier liegt, und Dateinamen wie `20261126120000_name.sql` – es würde abbrechen oder zum „Reparieren“ der gemeinsamen Historie auffordern und so der anderen App in die Quere kommen. Der Workflow fasst deshalb nur die Datei an, die du nennst.



Im kostenlosen Plan pausiert Supabase ein Projekt, wenn es etwa **eine Woche lang nicht benutzt** wurde. Die App zeigt dann „Keine Verbindung zum Server“, obwohl du online bist. Deine Daten gehen dabei **nicht** verloren.

So aktivierst du es wieder:
1. Gehe auf **https://supabase.com/dashboard** und melde dich an.
2. Klicke auf dein Projekt. Dort steht „Project is paused“.
3. Klicke auf **Restore project** (bzw. **Resume**) und warte ein paar Minuten.
4. Öffne die App neu.

**Automatisch wach halten:** Der Workflow „Supabase wach halten“ (`.github/workflows/keep-alive.yml`) fragt die Datenbank alle 3 Tage kurz ab, damit das Projekt gar nicht erst pausiert. Er nutzt dieselben zwei Secrets wie die Veröffentlichung. Schlägt er fehl, bekommst du von GitHub eine E-Mail. Dann ist das Projekt vermutlich doch pausiert.

> Achtung: GitHub schaltet zeitgesteuerte Workflows ab, wenn 60 Tage lang nichts ins Repository gepusht wurde. Du bekommst vorher eine E-Mail. Dann im Tab **Actions** beim Workflow „Supabase wach halten“ auf **Enable workflow** klicken.

---

## Aufbau des Codes (für eigene Änderungen)

```
src/
├─ lib/            Reine Logik ohne Oberfläche, gut testbar
│  ├─ dates.ts       Datumsrechnung und -formatierung (TT.MM.JJJJ, Wochenstart Montag)
│  ├─ layout.ts      Position der Blöcke im Zeitraster, Überlappungen
│  ├─ grouping.ts    Gruppen der Liste „Als Nächstes“
│  ├─ grades.ts      Notenschnitt, Gesamtschnitt, Zeugnisnote, Notenrechner, Semester
│  ├─ targets.ts     Notenziele, geplante Tests, „Was wäre, wenn“
│  ├─ overdue.ts     Gruppen „Überfällig“ und „Note eintragen?“
│  ├─ week.ts        Kacheln „Noch diese Woche“ und „Lernwoche“ (Stunden pro Fach)
│  ├─ heatmap.ts     Heatmap: Punkte und Anzahl pro Tag, stressigste Woche
│  ├─ studyBlocks.ts Lernzeiten mit dem Termin mitverschieben
│  ├─ periods.ts     Ferien & freie Tage: Arten, Tage nachschlagen, Countdown und Schultage
│  ├─ sun.ts         Sonnenstand in der Kachel „Nächster Test“ (sinkt bis zum Testtag)
│  ├─ golden.ts      Golden Hour: Lernzeit beginnt bald oder läuft
│  ├─ celebrate.ts   Wann ein Test fertig gelernt ist (für die kleine Feier)
│  ├─ files.ts       Anhänge: Symbole, Grössen, Links prüfen
│  ├─ swipe.ts       Wischgesten erkennen
│  ├─ filters.ts     Filter und Suche
│  ├─ categories.ts  Kategorien mit Symbolen, Farbvorschläge für Fächer
│  ├─ cache.ts       Offline-Speicher
│  ├─ outbox.ts      Offline-Warteschlange (Abhaken, Einträge, Noten) und Konflikte
│  ├─ refresh.ts     Wann beim Zurückkehren in die App neu geladen wird
│  ├─ router.ts      Adressen wie #/woche/2026-10-20
│  └─ ics.ts         Notizen für einen späteren Export in den Apple-Kalender
├─ data/           Verbindung zu Supabase (Laden, Speichern, Login, Realtime)
│  └─ api/           Alle Datenbank-Zugriffe, nach Bereich (Laden, Einträge, Anhänge, Noten …)
├─ components/     Bausteine (Formular, Kopfzeile, Filter …)
│  ├─ home/          Kacheln der Heute-Übersicht
│  └─ grades/        Fach-Karte, Notenrechner, Ziel-Auswahl des Noten-Tabs
├─ styles/         Gestaltung (Design Sunset: Farben, Himmel nach Tageszeit, Bausteine, Animationen, Details),
│                  eingebunden über index.css
└─ views/          Die Ansichten Monat, Woche/Tag, Liste, Suche, Fächer, Login
supabase/migrations/  Datenbankstruktur (SQL)
tests/                Automatische Tests (npm test)
```

Häufige Kleinigkeiten:
- **Symbole der Kategorien ändern:** `src/lib/categories.ts`
- **Arten und Farben von Ferien & freien Tagen:** `PERIOD_KINDS` in `src/lib/periods.ts`
- **Höhe einer Stunde im Raster:** `HOUR_HEIGHT` in `src/views/TimeGrid.tsx`
- **App-Icon neu erzeugen:** Farben (`PALETTE`) oder Formen (`SHAPES`) in `scripts/generate-icons.mjs` anpassen, dann `npm run icons` – erzeugt `favicon.svg` und alle PNG-Icons in `public/`
