# Questlog

Tagesquests, drei Rätselspiele, ein ausbaubares Lager und ein Shop. Die neutrale Version enthält keine persönlichen Aufgaben, Spielstände oder Gerätecodes aus einer privaten Installation.

[Questlog auf GitHub Pages öffnen](https://jeremias189.github.io/questlog/)

## Spielen

Das Lager am See ist der Startbildschirm. Tippe auf **Ausbau**, **Waldhütte** oder **Steg**, auf das Feuer für den Stufenvergleich oder auf die Figur für den Shop. Unter dem Lager stehen die ersten drei offenen Tagesquests, laufende Bonusetappen, die Truhe und dein nächstes Ziel. **Quests** öffnet die vollständige Liste mit dem heutigen Tag und den drei Nachtragstagen.

**Lesen, Trading und Lernen** haben je zehn Etappen. Mit dem Haken schließt du die nächsten 20 Seiten oder Minuten ab. Tippe auf den Titel, um den bisherigen Tageswert von 0 bis 200 einzutragen, eine Etappe zurückzunehmen oder **Alle 10 Belohnungen** zu öffnen. Bei 65 gelesenen Seiten sind die ersten drei Etappen bezahlt und 15 Seiten für die vierte angerechnet. Das Bücherregal zählt 65 Seiten. Die erste Etappe erfüllt das Tagesziel, alle weiteren sind freiwillig. Training bleibt unverändert.

Für jede weitere Etappe erhöht sich die Auszahlung um 2 XP und 1 Gold. Ohne Fähigkeiten erhältst du für die ersten 20 Seiten 40 XP und 20 Gold, für die nächsten 20 Seiten weitere 42 XP und 21 Gold. Die erste Auszahlung legt die Fähigkeitenboni für den Tag fest. Bereits ausgezahlte Etappen behalten ihren bisherigen Wert. Bei parallelen Einträgen für denselben Tag zählt der höhere Gesamtfortschritt einmal. Lade das Spiel auf allen Geräten neu, damit sie auch Tageswerte über 20 synchronisieren können.

Im **Ausbau** kannst du alle sechs Gebäude und fünf Fähigkeiten direkt im Bild oder in der Liste auswählen. Jede der 66 Verbesserungen verändert ihren eigenen Ort. Das Fernrohr gehört zu **Fähigkeiten → Lernkunst** und steht links oben auf dem Felsen. In der Vorschau wechselst du kostenlos zwischen zwei benachbarten Stufen. Erst **Ausbauen** gibt Gold aus. Die Sturmwacht öffnet nach 36 Gebäudestufen.

Im **Shop** zeigt **Boni** die eigenen Attribute jeder Stufe. **Vergleich** zeigt, was du beim Wechsel gegenüber dem aktiven Teil im Kampf gewinnst oder verlierst. Tippe auf eine Stufe für die Anprobe. Falls dir Zwischenstufen fehlen, siehst du dort den Gesamtpreis ab deiner aktuellen Stufe. Ein separat gewähltes Kampfset behältst du beim Kauf. Du kannst es unter **Kampfausrüstung** wechseln.

Nach dem Update Questlog auf allen verbundenen Geräten einmal neu laden. Die bisherige Adresse, der Geräteschlüssel und der Speicherort bleiben gleich. Alte Versionen können den Abgleich bei einem Kauf mit Reiseschuppen pausieren. Die neue Fassung führt die zwischenzeitlichen Änderungen beim nächsten Abgleich zusammen.

Das Spiel merkt sich den Fortschritt im Browser. Bei eingerichteter Synchronisation erscheint unter **Einstellungen** der Status **Synchronisiert**. Auf dem ersten Gerät unter **Geräte verbinden** den Code anzeigen und auf dem zweiten Gerät dort eingeben. Die Eingabe ersetzt den dort aktiven Spielstand nach Bestätigung. Wer den Code kennt, kann das Spiel lesen und verändern. Den Code privat aufbewahren. Geräte mit voneinander getrennten Browserprofilen werden einzeln verbunden.

Für den Umzug aus der alten Vorschau dort **Einstellungen → Zum neuen Spiel wechseln** wählen und die Übernahme im neuen Tab bestätigen. Dabei wird der Spielstand direkt zwischen den Tabs übertragen. Der alte Gerätecode bleibt in der Vorschau. Die GitHub-Version hat ihren eigenen Code.

Eine Sicherung lässt sich unter **Spielstand sichern** als JSON-Datei herunterladen und in einer neuen Installation mit **Spielstand laden** einspielen. Sie enthält auch persönliche Aufgaben, aber keinen Gerätecode. Bei einem Serverwechsel zuerst eine Sicherung vom bisherigen Server laden und anschließend die anderen Geräte mit dem neuen Code verbinden.

## Selbst betreiben

Node.js 22.13 oder neuer genügt. Es gibt keine zusätzlichen npm-Laufzeitabhängigkeiten.

```sh
npm run build
npm test
HOST=127.0.0.1 npm start
```

Der Server liefert die statischen Dateien aus `docs` und stellt den Abgleich unter `/api/save` bereit. Im Browser `http://localhost:3000` öffnen. Außerhalb von localhost ist für Web Crypto HTTPS erforderlich. Für einen dauerhaft laufenden Node-Server mit persistentem Speicher `GAME_DB` auf eine SQLite-Datei außerhalb der Webdateien setzen. `PORT` und `HOST` steuern die Bindung. Einen öffentlich erreichbaren Dienst mit HTTPS, Anfragelimits und begrenztem Speicher betreiben.

## GitHub Pages

Den Inhalt von `docs/` als Website ausliefern. In **Settings → Pages** lässt sich dafür der Branch `main` mit dem Verzeichnis `/docs` auswählen. Die Grafiken nutzen relative Pfade, auch auf einer Projektseite unter `/questlog/`. Die Stammseite und Quellen sind öffentlich, wenn das Repository öffentlich ist.

Für die veröffentlichte Questlog-Version ist ein separater Speicherdienst eingerichtet, der die verschlüsselten Daten verwaltet. Nur die offizielle Spielseite verwendet ihn.

GitHub Pages kann keine Serverprogramme ausführen. Ohne konfigurierten Dienst speichert die Seite auf github.io den Fortschritt im jeweiligen Browser. Für automatischen Abgleich kann der mitgelieferte Worker mit einer D1-Datenbank oder ein eigener HTTPS-Endpunkt verwendet werden.

1. In einer D1-Datenbank die Migration `server/0001.sql` anwenden und die Datenbank mit dem Worker als `DB` verbinden.
2. `server/worker.mjs` mit dem Modul `server/api.mjs` veröffentlichen. Die Umgebungsvariable `GAME_ORIGIN` muss exakt der Ursprung der Spielseite sein, etwa `https://beispiel.github.io`, ohne Pfad und ohne abschließenden Schrägstrich. Für den Worker Anfragelimits und ein Ausgabenlimit setzen.
3. Das Spiel mit `SYNC_ORIGIN=https://beispiel.workers.dev npm run build` bauen. Hier die eigene Worker-Adresse einsetzen. Keine Zugangsdaten in der Adresse speichern. Die geänderte `docs/index.html` auf GitHub ablegen.
4. Im Spiel prüfen, ob der Status **Synchronisiert** erscheint. Bei einem separaten Gerät mit dem Gerätecode verbinden.

## Speicherung und Tests

Der Browser erzeugt einen zufälligen Gerätecode. Web Crypto leitet mit HKDF zwei getrennte Schlüssel ab. Nur die vom Code abgeleitete Schreibberechtigung und der mit AES-GCM verschlüsselte Spielstand werden übertragen. Die Datenbank speichert die Kennung als Hash, die Versionsnummer und verschlüsselte Daten. Bei gleichzeitigen Änderungen vergleicht der Client beide Spielstände mit der letzten bestätigten Fassung. Dieselbe Tagesquest, Truhe, Rätselbelohnung oder Ausbaustufe zählt nur einmal. Falls das Gold für zwei gleichzeitig vorgenommene Käufe nicht reicht, haben bereits bestätigte Käufe Vorrang.

Die Anwendung prüft im Vordergrund alle zehn Sekunden und beim Zurückkehren auf Änderungen. Nach Spielaktionen beginnt der Upload nach kurzer Verzögerung. Bei unterbrochener Verbindung bleibt der lokale Stand erhalten. Verlorene Codes können ohne ein verbundenes Gerät oder eine Sicherung nicht wiederhergestellt werden.

`npm test` prüft die Zusammenführung von Fortschritten, doppelte Belohnungen, konkurrierende Einkäufe, Zugriffsgrenzen und die Versionskontrolle. Der Build übernimmt die Dateien aus `src/`. Die Lizenzen der eingebetteten Schriftarten und Symbole stehen am Ende der HTML-Datei.

## Die Nachtlande

Vom Lager öffnen die Waldhütte und der Steg zwei Wege. Am Steg führt die Karte neben dem Boot zu den vier Bossen und in die Reliktschmiede. In der Mitte der Weltkarte führt „Dein Lager“ zurück zum See. Der bisherige Ausbau des Vorratshauses gilt für den Steg mit. Alle Gebäude sind weiterhin für Gold ausbaubar.

Die Hütte erlaubt freie Kombinationen aus sechs Bereichen. Ein Zimmerstil ist eine Vorschau. Erst das Speichern übernimmt die verfügbaren Stücke. Die automatische Beleuchtung richtet sich nach der Ortszeit des Geräts. Ab 6 Uhr ist Tag, ab 19 Uhr Abend. Unter Freischaltungen lässt sich ein Wunsch an die Questliste heften. Die Rüstkammer prüft bei jedem Kauf den Besitz der vorigen Stufe, die Aufgabe und das verfügbare Gold. Bereits gekaufte Stufen bleiben erhalten.

Unter **Waldhütte → Schätze** belegen nur das magische Bücherregal, der Alchemietisch und das Handelszimmer die Tischnische. Die Kristallkugel am Fenster hilft einmal pro Tag bei einem Rätsel. Die Runen über der Tür öffnen Übungsrätsel ohne Belohnung. Das Buch auf der Truhe öffnet die Bibliothek mit Lesefortschritt und Kapiteln. Das Banner führt über den Goldenen Thron in die Ruhmeshalle mit den bisherigen Siegen.

**Titanenrüstung** und **Schwarze Diamantkrone** lassen sich vor der geheimen Freischaltung anprobieren. Danach kaufst du ihre drei Stufen der Reihe nach im Shop. Die Rüstung ersetzt den Umhang und gibt Rüstung und Leben. Die Krone ersetzt die Kopfbedeckung und gibt Startfokus und mehr Schaden beim Runenkonter. Beide lassen sich gemeinsam tragen. Ein eigenes Kampfset änderst du unter **Shop → Kampfausrüstung**.

Die Daten der Erweiterung stehen im optionalen Feld `realm` der vorhandenen Sicherung. Ein fehlendes Feld erzeugt beim Laden die Grundausstattung. Die Queststatistik wertet auch frühere Tagesdaten aus. Belohnungen, Käufe und Einrichtung werden mit dem bestehenden Gerätecode abgeglichen. Der laufende Kampf bleibt beim Wechsel zwischen Spielansichten erhalten und endet beim Neuladen. Für ein Update die Seite auf allen verbundenen Geräten neu laden.

## Die Sturmwacht

Der Einstieg ist im Lager und am Steg verfügbar. Der Direktlink im bestehenden Spiel endet auf `#sturmwacht`. Ab 18 Gebäudestufen erscheint die Flaschenpost, ab 27 die Drachenpost und mit allen 36 Gebäudestufen öffnet sich die Insel. Die Fähigkeiten zählen separat. Die Waldhütte bleibt unabhängig vom Turmzimmer eingerichtet.

Über **Vergleichen** (auf dem Handy das Symbol mit den vier Ecken) kannst du die vier Inselbauten und die drei Möbelstücke in jeder Stufe ausprobieren. Ein Tipp auf ein Detailbild ändert nur den ausgewählten Bereich. Die Vorschau gibt kein Gold aus und ändert den Spielstand nicht.

Die [Vorschau ohne Spielstand](https://jeremias189.github.io/questlog/sturmwacht.html) nutzt dieselben Bilder und Bildausschnitte. Zum Speichern gibt es je eine Bildübersicht für [die Insel](docs/sturmwacht-insel.jpg) und [das Turmzimmer](docs/sturmwacht-zimmer.jpg).

Ab der Überfahrt zählen neu abgeschlossene Quests für den Seeweg. Die Werft wird ab der zweiten Meile benötigt. Zusätzliche Meilen bleiben erhalten. Am Fluttor schließt man nach sechs Meilen eine Reise ab. Ab der ersten abgeschlossenen Reise gibt es für den ersten Sieg je Schwierigkeitsgrad gegen Nerath Beute. Vorher ist Training möglich. Die Brücke zählt ab dem Bautag Wochen mit mindestens vier aktiven Tagen. Für die Schuppen zählt der höhere der beiden Werte aus vollständigen Wochen und Dreiergruppen abgeschlossener Reisen. Der Reiseweg liefert höchstens acht Schuppen. Der erste Sieg auf Brandung bringt eine weitere. Gezeitenteile brauchen eine Schuppe je Stufe und gehören zur Kampfausrüstung. Die Rüstkammer im Shop bestimmt weiterhin das Aussehen.

`src/coast.js` verwaltet Kosten, Käufe, Aufgaben und das optionale Feld `coast` im bisherigen verschlüsselten Spielstand. `src/sturm/` enthält Darstellung, Kampf und Drachenpost. Der Build bündelt alles in der vorhandenen Spielseite. Nur die Bilder werden separat geladen. Das Kapitel verwendet die vorhandenen Geräteverbindungen und sendet keine eigenen Netzwerkabfragen für Spielstände.

## Gold und Kämpfe

Das Lager bringt zwei Gold pro Stunde. Jeder der ersten 16 Levelaufstiege erhöht den Stundenertrag um 0,125 Gold. Je Ausbaustufe bringt das Lagerfeuer 0,125, die Waldhütte 0,375, der Aussichtsturm 0,75 und die Goldmine 1,125 Gold pro Stunde. Ausbau und Vorschau zeigen den Beitrag des jeweiligen Gebäudes. Die Lagerübersicht zeigt den gesamten Stundenertrag.

In den Nachtlanden bringt wiederholtes Blocken keinen weiteren Fokus. Gegen Nerath auf Albtraum gibt es beim dritten gelungenen Strudelkonter sieben zusätzliche Schadenspunkte pro Stärkepunkt. Der freiwillige Set-Tipp vergleicht ausschließlich bereits vorhandene Ausrüstung und ändert die Kleidung im Lager nicht.

Die [Testanleitung](qa/README.md) beschreibt den Jahrestest, die isolierten Browserprüfungen und den Wechsel von der vorherigen Version.
