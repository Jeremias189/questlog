# Questlog im Jahrestest

Die ursprüngliche Testfassung liegt auf dem Zweig `qa/lagerwelt-365`. Vergleichsstand ist `b069a167ba825b934028050e5d030df86965f343`. Alle folgenden Befehle laufen vom Projektverzeichnis aus. Die Skripte laden ausschließlich synthetische Spielstände. Der Server mit einer produktiven Datenbank wird dafür nie benötigt.

## Simulation

```sh
node build.cjs
node --test --test-isolation=none test/*.test.mjs
node qa/year.mjs b069a16 800 qa/basis.json
node qa/year.mjs worktree 800 qa/lager.json
ADAPT=1 node qa/year.mjs worktree 800 qa/empfehlung.json
```

Der erste Lauf liest die historischen Quelldateien mit Git. Die anderen beiden lesen den Arbeitsbaum. Die Stichprobe pro Profil ist 800. Alle drei Varianten verwenden dieselben 4.000 Startwerte. Pro Figur beginnt der Zufallsgenerator bei 27122026 + 100000 × Profilindex + laufende Nummer ab null. Für Einkäufe, Land- und Seekämpfe gibt es getrennte Zufallsfolgen. Das Kalenderjahr ist 2027. Jede der 365 Wiederholungen entspricht einem Tag, auch wenn keine Anmeldung stattfindet.

| Profil | Besuch | Je Quest | Je Rätsel | Kampf | Konter | Ausbaugewicht |
|---|---:|---:|---:|---:|---:|---:|
| Gelegentlich | 32 % | 42 % | 9 % | 13 % | 56 % | 0,63 |
| Regelmäßig | 73 % | 69 % | 27 % | 25 % | 73 % | 0,60 |
| Täglich | 97 % | 91 % | 74 % | 50 % | 92 % | 0,72 |
| Rätsel | 78 % | 31 % | 89 % | 18 % | 79 % | 0,40 |
| Kampf | 85 % | 56 % | 21 % | 90 % | 85 % | 0,39 |

Abschluss- und Kampfchancen gelten pro Besuch. Pro aktivem Tag sind acht Standardquests, neun Rätsel, eine Tagestruhe, eine Kampfentscheidung je Region und maximal eine Landung vorgesehen. Höhere Ausbaugewichte bevorzugen Gebäude vor Talenten. Bis zu 18 passende Briefe werden an geraden Kalendertagen ausgewählt. Die Drachenfreischaltung wird geprüft. Der Besuch beginnt jeweils nach einem ganzen Vielfachen von 24 Stunden. Passive Erträge enden an der Sammelgrenze.

Der Simulator lädt die Preis-, Kampf-, Belohnungs- und Freischaltfunktionen direkt aus dem Spiel. Er ersetzt DOM, Dialoge, Zeitablauf und Spielentscheidungen. Die Journalstatistik wird inkrementell geführt und am Ende jedes Laufs mit der Spielfunktion abgeglichen. Der Versuch mit ADAPT übernimmt vor dem dritten Anlauf einer Schwierigkeit einmal den Ausrüstungsvorschlag. Die anderen Reihen behalten die nach dem Kauf getragene Ausrüstung. Die Ergebnisse sind modellabhängig. Subjektiver Spielspaß, reale Nutzungsraten, eigene Quests, Reliktkäufe, perfekte Kampfoptimierung und das Zusammenspiel alter und neuer Geräteversionen werden nicht geschätzt.

## Ergebnisse lesen

- `milestones` enthält je Ereignis die Anzahl erreichter Ziele und die Tage des 10., 50. und 90. Perzentils unter den erfolgreichen Figuren. `b18`, `b27` und `b36` zählen Gebäudestufen. `island` zählt alle vier Inselkäufe, `trip` die erste Landung, `nerath` den ersten Sieg auf Brandung und `dragon` die Freischaltung des Begleiters.
- `metrics` enthält Jahresmittelwerte. `gold` ist Restgold, `idle` ist passives Einkommen, `gear` und `tide` zählen gekaufte Stufen samt Grundausstattung. `clears` und `attempts` betreffen die Nachtlande. `trend` zeigt alle 30 Tage und zum Jahresende Gebäude, Guthaben, XP und Talente.
- `fights` enthält je Nerath-Stufe die Zahl der Figuren mit Sieg und die Summe ihrer sowie aller anderen Versuche. `guard` prüft acht Kämpfe mit Schutz, Tränken und Sternhieb ohne gelöste Konter.
- Bei regelmäßigen Besuchen verschiebt sich die Insel von Tag 33 auf Tag 98. Das verbleibende Gold fällt im Mittel von 2.613.623 auf 195.228. Für seltene Besuche liegt der Median bei 254 Tagen. Die Bandbreite und hohe Restbestände sprechen für weitere Spieltests vor einer Freigabe.

## Browser und Grafik

Playwright ist nur für diese Tests nötig. Verwendet wurden Node 24, Playwright 1.62.1, Chromium und Linux-WebKit. Der Pfad zum Chromium-Programm kann über CHROMIUM gesetzt werden. Bei einer frischen Installation lassen sich die Testwerkzeuge lokal mit `npm install --no-save --package-lock=false playwright@1.62.1` und `npx playwright install chromium webkit` ergänzen.

```sh
mkdir -p test/output/before
git archive b069a16 docs | tar -xf - -C test/output/before
node qa/screens.cjs test/output/before/docs test/output/vorher all
node qa/screens.cjs docs test/output/nachher all
WEBKIT=1 node qa/screens.cjs docs test/output/webkit all
node qa/art.cjs test/output
node qa/journeys.cjs test/output/before/docs
WEBKIT=1 node qa/journeys.cjs test/output/before/docs
node qa/upgrade.cjs
WEBKIT=1 node qa/upgrade.cjs
node qa/preview.mjs
```

Die Browser erhalten ihre Dateien aus dem lokalen Verzeichnis. HTTP-Anfragen an fremde Ziele werden abgewiesen. Browserinterne Bildadressen dürfen geladen werden. Die Geräteprüfung nutzt die Serverfunktion mit einem Speicher im Arbeitsspeicher. Notion wird nur mit nachgebildeten Antworten geprüft. Visuelle Ergebnisse verbleiben lokal. Die Tests erzeugen auch Bilder fortgeschrittener Spielzustände.

Die optionale statische Vorschau liegt unter `test/output/demo/questlog-qa365.html`. Sie nutzt nur flüchtige Daten. Mit Neuladen beginnt das gewählte Profil neu. Für den Test dieser Seite ist kein echter Gerätecode nötig. Die Vorschau gehört nicht in das Verzeichnis für GitHub Pages.

## Vergleich der Startansicht

`node qa/load.cjs test/output/before/docs test/output/load.json` wechselt die Reihenfolge von Basis und Testzweig ab und öffnet für jede Messung ein neues Chromium-Profil mit 390 × 844 CSS-Pixeln. Nach je einem Aufwärmlauf folgen zehn Messungen. Die Zeit endet mit der ersten fertig gezeichneten Lagerszene. Die Bytezahl summiert lokale Dateien ohne Transportkompression. Eine Mobilfunkverbindung und die tatsächliche Renderzeit eines iPhones sind damit nicht gemessen.

## Gegenprüfung der Set-Empfehlung am 29.12.2026

Der erste Vorschlag bewertete fehlerfreie Runenfolgen. Der aktualisierte Vergleich prüft bei beiden Angriffsreihenfolgen auch jeweils einen Fehler beim ersten, zweiten oder dritten Strudel. Ein perfekter Verlauf zählt vierfach, die drei Fehlerfälle zählen je einfach. Die echte Ausrüstung wechselt ausschließlich nach Bestätigung. Der Tipp ist eine Entscheidungshilfe für eine feste Taktik.

Im Profil Gelegentlich steigt die Zahl der Figuren mit Albtraum-Sieg bei angenommenem Vorschlag von 155 in der [ersten Testfassung](https://github.com/Jeremias189/questlog/blob/328a6437c336350ff046a9cfc429bfc57fc82d8e/qa/empfehlung.json) auf 185 von 800. Ohne Tipp sind es 163, auf dem schnelleren Hauptzweig 318. Hintergrund sind unter anderem 995 statt 4.228 Versuche ohne Tipp im simulierten Jahr. Alle anderen Profile erreichen mit Tipp weiterhin 800 von 800 Jahressiegen. Persönliche Ergebnisse können abweichen. Die Wirksamkeit bei seltenem Spiel und die hohe Erfolgsquote bei häufigen Besuchen bleiben vor der Freigabe zu prüfen.


## Wechsel zwischen Spielversionen

Mit dem optionalen Pfad zur Basisversion in `qa/journeys.cjs` startet ein Testgerät mit dem bisherigen Spiel. Ein zweites lädt dasselbe künstliche Konto im Testzweig und gibt eine Schuppe aus drei Reisen aus. Das erste Gerät erledigt eine weitere Quest. Die alte Prüfung erkennt diese Quelle für Schuppen noch nicht an und pausiert den Abgleich. Nach Neuladen mit der aktuellen Version müssen auf beiden Geräten der Kauf und beide Quests erhalten bleiben. Das gelang in Chromium und Linux-WebKit. Für einen späteren Versionswechsel beide Geräte aktualisieren. Eine dauerhaft geöffnete Altversion kann neue Käufe nicht verarbeiten.


Der zusätzliche Test `qa/upgrade.cjs` benötigt den Git-Stand b069a16. Er lädt die alte und neue Spielseite nacheinander unter demselben lokalen Testpfad. Je ein künstlicher Spielstand vor der 18., 27. und 36. Gebäudestufe wird vollständig verglichen. Anschließend prüft das Skript Ausbaukosten, Zugang zur Sturmwacht, Nachträge, bereits geöffnete Truhen und den nächsten Neustart. Alle HTTP-Anfragen bleiben abgefangen.
