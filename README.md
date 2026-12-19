# Weltreise · Costa Deliziosa 2026/27

Eine einzelne HTML-Seite, die die 141-tägige Weltkreuzfahrt von Civitavecchia nach
Civitavecchia (24. Nov 2026 – 13. Apr 2027) verfolgbar macht – für die Familie zuhause
und für die Reisende an Bord.

Öffnen: `index.html` (lokal per Doppelklick oder als GitHub Page).
Kein Build, keine Abhängigkeiten außer Leaflet (Karte) und Open-Meteo (Wetter).

## Gestaltung

Helles Logbuch: warmes Papier, Marineblau, Messing als Akzent, Petrol für alles Live.
Grundschrift 17 px, kleinste Schrift 13 px, Kontrast mindestens 6:1.
Der Entwurf liegt als Design-Canvas vor: https://claude.ai/code/artifact/2898c283-720b-4994-99d8-72279c40eabf

## Was die Seite zeigt

**Bordkarte (Livestatus, rechts oben)**
- Status: im Hafen, auf See, vor der Reise oder angekommen
- Bordzeit laut Fahrplan: im Hafen die Ortszeit, auf See die Zeit des letzten Hafens, in Schritten von einer Stunde
  auf die des nächsten umgestellt (gleichmäßig auf die Nächte der Etappe verteilt, der letzte Schritt in der Nacht vor
  der Ankunft). Die tatsächliche Nacht nennt das Bordprogramm; die angenommenen Nächte stehen unter „Zeitumstellungen“
- Richtige Uhrzeit auch bei falsch gestellter Geräteuhr: An Bord wird das Handy oft von Hand auf Bordzeit gestellt, ohne
  die Zeitzone zu ändern; dann geht seine Weltzeit um Stunden falsch. Die Seite holt die Uhrzeit deshalb vom Server
  (Kopfzeile `Date`), rechnet ab zwei Minuten Abweichung damit weiter und sagt es in der Bordkarte
- Position, Fahrt über Grund, Kurs, Wetter am Schiff, Seegang und Wassertemperatur
  (mit Einordnung: badewarm, angenehm, frisch, kalt)
- Nächster Hafen mit geplanter Ankunft, Distanz in Seemeilen und **erwarteter Ankunft**
  (aus Position und Geschwindigkeit gerechnet, mit Abweichung zum Fahrplan)
- Ankunftszeit zusätzlich in Wiener Zeit – praktisch für Anrufe
- Hinweis, ob an Bord gerade eine gute Zeit für einen Anruf ist
- Fortschritt in Reisetagen und Seemeilen

**Route**
- Alle 53 Anläufe mit Liegezeiten, Seetagen und aktueller Ortszeit je Hafen
- Karte mit Gesamtroute, bereits gefahrener Strecke und Schiffssymbol (Kurs gedreht)
- Tagesband über alle 141 Tage: Hafentage, Seetage, heute
- Suche nach Hafen oder Land, Filter „Seetage“ und „ab heute“

**Je Station**
- Bild aus Wikipedia, Kurzbeschreibung, Sehenswürdigkeiten
- Datum, Liegezeit, Dauer an Land, Ortszeit, Zeitunterschied zu Wien, Distanz zum Schiff
- Wetter vor Ort jetzt (inkl. Sonnenauf- und -untergang, Wassertemperatur) sowie Vorhersage
  für den Anlauftag, sobald er in der 16-Tage-Vorhersage liegt; Wassertemperatur am Anlauftag,
  sobald er in der 7-Tage-Marinevorhersage liegt
- Klima im Monat des Anlaufs (Tag, Nacht, Regenwahrscheinlichkeit) und Absprung zum Hafenführer von
  CruiseSheet (`cruisesheet.com/port/…`);
  die Werte stehen in `index.html` in `CRUISESHEET` (Stand 13. Nov. 2026). Civitavecchia fehlt dort,
  für Panama-Stadt führt CruiseSheet noch Colón
- **Zurück zum Schiff:** üblicher Liegeplatz, Knopf „Weg zum Schiff“ (Google Maps) und eine Karte zum
  Vorzeigen für den Taxifahrer. Liegeplatz und Telefon des Hafenagenten laut Tagesprogramm lassen sich je
  Anlauf eintragen und werden mit allen geteilt
- **Sätze zum Vorzeigen:** sieben Sätze in der Landessprache, groß am Bildschirm, mit Englisch und Deutsch darunter
- **Geld im Kopf:** Umrechner mit Tageskurs, dazu Richtpreise für klassische Fahrten und einen Kaffee aus
  `data/landgang.json` (im Nov. 2026 recherchiert, mit Quellen; wo nur wenige Quellen vorlagen, als
  grobe Schätzung gekennzeichnet)
- Hafenführer zum Aufklappen: Sehenswürdigkeiten, Ziele in der Nähe, Lage des Hafens, Unterwegs vor Ort,
  Einkaufen und häufige Fragen – deutsche Zusammenfassung der CruiseSheet-Hafenseiten in
  `data/hafeninfo.json` (Stand 13. Nov. 2026), mit Absprung zur Quelle
- Ankunftsprognose, wenn es der nächste Hafen ist
- Verweis auf das Reisetagebuch in FindPenguins
- Links zu Google Maps, Wikipedia, Windy und ein kopierbarer Direktlink

**Unterwegs zu sehen**
- 255 Wegmarken entlang der ganzen Strecke: Kaps, Meerengen, Inseln, Vulkane, Brücken, Hafeneinfahrten,
  dazu Äquator, Wendekreise, Nullmeridian und Datumsgrenze. 65 davon sind als große Höhepunkte (★) markiert
- Kachel in der Bordkarte mit der nächsten Wegmarke, Liste über den Knopf **Unterwegs** (Direktlink
  `index.html#unterwegs`) mit geschätzter Uhrzeit an Bord und in Wien, Seite (Backbord/Steuerbord) und Kurztext,
  Rauten auf der Karte (★ in jeder Zoomstufe, die übrigen ab der Regionalansicht; Knopf **Wegmarken** blendet sie
  aus). Die Routenlinie folgt dem Seeweg über die Wegmarken
- Hinweis, sobald sich das Schiff nähert, und noch einmal, wenn die Wegmarke querab liegt: bei offener App als
  Einblendung, sonst als Push-Nachricht – siehe „Benachrichtigungen zu Wegmarken“

**Landausflüge**
- Je Hafen Ausflüge mit Uhrzeit, Dauer, Treffpunkt und Hinweisen erfassen, später einzeln ändern oder löschen
- Erscheinen in der Routenliste, in der Bordkarte (heute bzw. nächster Hafen) und im Kalenderexport
- Gemeinsame Liste über `data/ausfluege.json` (Vorlage: `data/ausfluege.example.json`),
  eigene Einträge bleiben im Browser; „Ausflüge als JSON“ kopiert sie zum Teilen

**Wetterwarnungen**
- Regelbasiert aus Open-Meteo: Böen, Gewitter und Seegang der nächsten 48 Std. an der
  Schiffsposition sowie Böen, Unwetter, Hitze und hohe Regenwahrscheinlichkeit am Anlauftag
  der nächsten drei Häfen (soweit in der 16-Tage-Vorhersage)
- Keine amtlichen Warnungen – als Hinweis gedacht, nicht als Ersatz für das Bordprogramm

**Zeitumstellungen an Bord**
- Aus den Zeitzonen der Häfen berechnet, inkl. Datumsgrenze im Pazifik
- Als Zeile in der Routenliste, als Kachel „Nächste Zeitumstellung“ und als Gesamtliste
- Costa nennt die genaue Nacht im Bordprogramm; die Seite zeigt Richtung und Umfang

**Die Reise in Zahlen**
- Laufende Bilanz: Seemeilen, Häfen, Länder, Reisetage, Zeitzonen, Umstellungen,
  Äquatorüberquerungen, längste Etappe, längste Liegezeit, nördlichster und südlichster Hafen
- Zum Reiseende die Abschlussstatistik

**Visa Status**
- Alle Reiseländer in den Gruppen „Nichts zu organisieren“, „Erledigt“ und „Offen“
- Visumpflicht, noch nötige Formulare und Direktlinks zu den BMEIA-Länderseiten
- Angaben zu Einreiseformalitäten vom 8. Oktober 2026; erledigte Schritte nach Auskunft der Reisenden

**Sonstiges**
- `Kalender .ics`: alle Anläufe als Kalenderdatei für Outlook, iOS oder Android
- **App neu laden** (unter der Bordkarte) holt die neueste Fassung der Seite, auch wenn sie als App am
  Startbildschirm liegt; Einträge bleiben erhalten. Beim Zurückkehren zur App prüft die Seite selbst, ob es
  eine neuere Fassung gibt, und lädt sie – außer es ist gerade ein Formular oder Dialog offen
- Als App installierbar (Web-Manifest + Service Worker), startet auch bei schwachem
  Schiffs-WLAN; Wetter- und Positionsdaten werden zwischengespeichert
- Direktlinks je Hafen (`index.html#hafen-21`)

## Woher kommt die Schiffsposition?

aisstream.io erlaubt keine Verbindungen direkt aus dem Browser. Deshalb holt ein Job im
Repository die Position serverseitig und die Seite liest nur noch das Ergebnis:

1. **AIS-Abgleich über GitHub Action** (`.github/workflows/position.yml`, Skript
   `scripts/fetch-position.mjs`): fragt alle 5 Minuten ab, lauscht je bis 4 Minuten auf eine
   Positionsmeldung der MMSI 247282900 und schreibt `position.json` und `status.json` auf den
   Branch `position-data`. Die Seite liest beide von `raw.githubusercontent.com`.
   Voraussetzung: das Repository-Secret **`AISSTREAM_KEY`** (Settings → Secrets and variables →
   Actions).
   **Dauerlauf statt Zeitplan:** GitHub startet Zeitplan-Jobs nur nach Möglichkeit. Gemessen bis 28. Nov. 2026
   waren es 3 bis 5 Starts am Tag statt der eingestellten 144 (mittlerer Abstand 4,5 Stunden, alle Läufe
   fehlerfrei) – das Schiff wurde also meist gar nicht abgefragt. Deshalb bleibt ein Lauf jetzt gut fünf Stunden
   aktiv; danach startet ein zweiter kleiner Job den nächsten Lauf – auch dann, wenn GitHub den Runner mittendrin
   beendet. Der Zeitplan (alle 20 Minuten) ist nur noch die Rückversicherung, falls die Kette doch reißt. Nach dem Übernehmen nach `main` einmal unter „Actions“ von Hand starten.
   Veröffentlicht wird nur bei wesentlicher Änderung (neue Position, Empfang ja/nein, gemeldete Wegmarke) und
   sonst alle 30 Minuten, damit der Branch klein bleibt. Neben der normalen Positionsmeldung nimmt das Skript
   auch die AIS-Langstreckenmeldung (Typ 27) an.
   Meldungen älter als 18 Stunden gelten nicht mehr als aktuelle Position; die Seite zeigt sie
   aber weiterhin als „Letzte AIS-Meldung vor …“ (vor der Reise als Schiffsposition, unterwegs als
   Marke „zuletzt gesehen“). `status.json` zeigt, wann zuletzt geprüft wurde und ob das Schiff in
   Reichweite einer Landstation war. Der Job kennt einen Diagnosemodus (Eingabe „diag“ beim
   manuellen Start), der alle Schiffe im Mittelmeer zählt und prüft, ob die Deliziosa darunter ist.
2. **GPS vom Handy an Bord** – für die hohe See, wo keine Landstation das Schiff erreicht. Am Handy, das
   mitreist, unter **An Bord: GPS teilen** einschalten: Beim Öffnen der App und danach alle paar Minuten, solange
   sie offen ist, sendet das Handy seine GPS-Position in den gemeinsamen Speicher (`pos/ship`). Alle Geräte und
   der Push-Job nutzen sie wie eine AIS-Meldung; es gilt die jeweils frischere. GPS geht ohne Internet, zum Senden
   braucht es das Bord-WLAN. Gesendet und angenommen wird nur, was zum Schiff passt: laut Fahrplan auf See und
   höchstens 400 sm von der erwarteten Position (oder passend zur letzten AIS-Meldung). Im Hafen wird nichts
   gesendet – dort liefert AIS, und das Handy ist oft mit auf Landgang. Voraussetzung: die Regeln aus
   `database.rules.json` (Bereich `pos`) sind eingespielt.
3. **Manuell eingetragene Position** – im Dialog **Positionsquelle** eintippen, gilt nur im
   eigenen Browser. „Position als JSON kopieren“ liefert den Inhalt für eine Notlösung über
   `data/position.json` im Repository.
4. **Fahrplan-Schätzung** – Großkreis zwischen den beiden Häfen, zeitlich interpoliert.
   Immer verfügbar, deutlich als Schätzung gekennzeichnet.

Terrestrisches AIS erreicht das Schiff in Häfen und bis etwa 40 sm vor der Küste. Auf hoher See
bleibt es bei der Schätzung; dafür bräuchte es ein bezahltes Satelliten-AIS-Abo, das der Job
ebenso einlesen könnte.

## Benachrichtigungen zu Wegmarken

Die Wegmarken stehen in `data/unterwegs.json`, je Etappe in Fahrtrichtung geordnet. Die Rechenlogik liegt in
`unterwegs.js` und wird von der Seite und vom Push-Job gleichermaßen benutzt:

- **Weg je Etappe:** Abfahrtshafen → Wegmarken → Zielhafen. Daraus ergibt sich die geplante Uhrzeit jeder
  Passage, und die Fahrplan-Schätzung der Schiffsposition folgt diesem Weg (etwa durch die Straße von Gibraltar)
  statt dem Großkreis über Land.
- **Mit AIS-Position** (höchstens 45 Minuten alt): „nähert sich“ ab dem Umkreis `r` der Wegmarke, mindestens
  aber eine halbe Stunde Fahrt vorher; „querab“, sobald sie 75° oder mehr seitlich liegt. Die Seite
  (Backbord/Steuerbord) kommt dann aus dem echten Kurs.
- **Ohne AIS** (hohe See) gilt die geplante Uhrzeit; die Nachricht sagt dann „laut Fahrplan“.
- Wegmarken mit `live: true` liegen an einer Route, die nicht feststeht (z. B. Seto-Inlandsee oder außen um
  Shikoku). Für sie kommt ein Hinweis nur, wenn die AIS-Position das Schiff wirklich in der Nähe zeigt.

**Push bei geschlossener App.** Der Positions-Job ruft alle 5 Minuten `scripts/notify-highlights.mjs` auf. Das
Skript verschickt die Nachrichten per Web Push an alle Geräte, die in der App „Benachrichtigungen einschalten“
gewählt haben, und merkt sich in `unterwegs-state.json` (Branch `position-data`), was schon gemeldet wurde.
Je Gerät einstellbar: alle Wegmarken oder nur die großen (★), Nachtruhe von 22 bis 7 Uhr Gerätezeit.

Einmalig einrichten:

1. **Repository-Secret `VAPID_PRIVATE_KEY`** anlegen (Settings → Secrets and variables → Actions). Der dazu
   passende öffentliche Schlüssel steht als `vapidKey` in `data/sync.json`. Neues Paar bei Bedarf:
   `npx web-push generate-vapid-keys`. Wird das Paar getauscht, müssen alle Geräte die Benachrichtigungen neu einschalten.
2. **Firebase → Realtime Database → Regeln:** Inhalt von `database.rules.json` neu einspielen. Neu ist der
   Bereich `push` mit den Anmeldungen der Geräte (Adresse beim Push-Dienst, Schlüssel, Zeitzone, Einstellungen).
3. Änderungen nach `main` übernehmen – der Zeitplan des Jobs läuft nur dort.

Ohne Schritt 1 und 2 rechnet der Job nur und sendet nichts; die App zeigt die Wegmarken trotzdem und meldet sie bei
geöffneter Seite. Am iPhone gibt es Push nur für die App am Home-Bildschirm (Teilen → „Zum Home-Bildschirm“, ab iOS 16.4).
Der Job fragt alle 5 Minuten ab: Eine Nachricht kann also einige Minuten nach dem eigentlichen Moment eintreffen.

Prüfen ohne zu senden:

```sh
PLAN=1 node scripts/notify-highlights.mjs                                   # alle Wegmarken mit geplanter Uhrzeit (UTC)
DRY_RUN=1 NOW=2026-11-28T19:15:00Z node scripts/notify-highlights.mjs       # was würde zu diesem Zeitpunkt gemeldet?
```

Eine Wegmarke in `data/unterwegs.json`:

```json
{"n": "Felsen von Gibraltar", "k": "meerenge", "lat": 36.125, "lon": -5.343, "s": "stb", "r": 25, "top": true,
 "t": "Kurztext …", "w": "Felsen von Gibraltar"}
```

`s` ist die Seite (`bb`, `stb`, `beide`), `r` der Umkreis in Seemeilen, `ab: true` nimmt einen abseits liegenden
Punkt aus dem Weg heraus, `f` ist der Anteil der Kanaldurchfahrt, `achse`/`wert` beschreiben eine Linie wie den Äquator.
Koordinaten, Reihenfolge und Seiten sind aus Seekarten-Wissen zusammengestellt und an der ersten AIS-Meldung geprüft
(Cabo de Palos: geplant 04:21 UTC, tatsächlich 04:18 UTC); die tatsächliche Route legt die Schiffsführung fest.

## Logbuch: wie es wirklich war

Der Knopf **Logbuch** (`index.html#logbuch`) zeigt für jeden Reisetag, was tatsächlich war: gefahrene Strecke, Fahrt,
Luft- und Wassertemperatur, Wind, Böen, Wellen, Luftdruck und Regen, dazu die Gesamtbilanz der Reise. Hat das Wetter
die Schwellen der Wetterwarnungen tatsächlich erreicht (Böen ab 34 kn, Wellen ab 2,5 m, Gewitter, Starkregen, Hitze ab
35 °C), steht beim Tag eine Wetterwarnung mit Höchstwert und Dauer; die Bilanz zählt die Tage mit Warnung. „Alle Stundenwerte
als CSV sichern“ liefert die Rohdaten für Excel.

Der Positions-Job schreibt dafür bei jedem Durchgang fort (`scripts/log-voyage.mjs`, Branch `position-data`):

- `spur.json` – alle AIS-Meldungen der Reise, höchstens eine je 10 Minuten: die tatsächlich gefahrene Spur.
- `logbuch.json` – je Stunde Position, Fahrt, Kurs, Herkunft der Position, Wetter und Seegang.

Die Position einer Stunde kommt aus der nächsten AIS-Meldung (±40 Min.), sonst gemittelt zwischen zwei Meldungen
(Lücke bis 3 Std.), im Hafen vom Liegeplatz, sonst aus der Fahrplan-Schätzung entlang des Seewegs; die Herkunft steht
bei jedem Wert. Wetter und Seegang liefert Open-Meteo für genau diesen Ort und diese Stunde – Modellwerte, keine
Messung an Bord. Fehlt eine Stunde oder ihr Wetter, wird sie nachgetragen (drei Tage je Durchgang, nach einem Fehler
eine halbe Stunde Pause).

**Rekonstruktion der ersten Reisetage.** Das Logbuch startete am 5. Dez. 2026. `data/logbuch-spur.json` enthält die 131
AIS-Meldungen seit der Abfahrt, zurückgewonnen aus dem Verlauf des Branchs `position-data`. Daraus und aus dem Fahrplan
entstehen die Stunden seit dem 24. Nov.; ihr Wetter lädt der Job beim ersten Lauf nach.

## Reisetagebuch (FindPenguins)

Erlebtes wird nicht in der App notiert, sondern in FindPenguins gepostet – und erscheint von dort in der App:

- **Im Hafenblatt** stehen unter „Was wir hier erlebt haben“ die Einträge zu diesem Hafen, mit Fotos und Text.
- **Seetage mit Eintrag** sind anklickbar – in der Routenliste, auf der Zeitleiste und als Fotomarke auf der Karte
  (dort, wo das Schiff an diesem Tag mittags laut Fahrplan war). Es öffnet sich ein Blatt für die Seestrecke mit den
  Einträgen (`index.html#seetag-<Nummer des Hafens davor>`).
- **Der Knopf Tagebuch** (`index.html#tagebuch`) zeigt alle Einträge, die neuesten zuerst.
- **Auf der Karte** trägt jeder Hafen mit Eintrag eine runde Fotomarke mit dem Titelbild des neuesten Eintrags, bei
  mehreren Einträgen mit Anzahl. Antippen öffnet das Hafenblatt beim Tagebuch. Das Vorschaubild kommt direkt von
  FindPenguins (`media.fp-files.com`); gespeichert wird nur der Dateiname.

So funktioniert es: FindPenguins hat keine Schnittstelle. Der Positions-Job liest deshalb etwa jede halbe Stunde die
Trip-Seite (`scripts/fetch-diary.mjs`, Adresse im Feld `liste` von `data/tagebuch.json`) und legt je Eintrag Kennung,
Titel, Datum, Ort und Anzahl der Fotos als `tagebuch.json` auf den Branch `position-data`. Texte und Fotos werden nicht
kopiert: Die App zeigt jeden Eintrag über die offizielle Einbettung von FindPenguins
(`findpenguins.com/embed/<nutzer>/footprint/<kennung>`), die Höhe meldet die Einbettung selbst. Zugeordnet wird zuerst
über den Titel (Hafenname, höchstens zwei Tage Abstand zum Anlauf), sonst über das Datum; was auf keinen Hafentag fällt,
gilt als Eintrag von See. `data/tagebuch-eintraege.json` ist der Stand vom 5. Dez. 2026 als Rückfall.

Grenzen: Ändert FindPenguins den Aufbau der Trip-Seite, bleibt die letzte gute Liste stehen, bis das Skript angepasst
ist. Die Einbettung zeigt den Anfang des Textes und die Fotos; der ganze Eintrag samt Kommentaren öffnet sich in
FindPenguins. `url` in `data/tagebuch.json` ist der Freigabelink des Trips für den Knopf „In FindPenguins öffnen“.

## Gemeinsame Landausflüge

Selbst eingetragene Landausflüge liegen zuerst im Browser. Ist in `data/sync.json` die Adresse
einer Firebase Realtime Database hinterlegt (Vorlage: `data/sync.example.json`), teilt die Seite
sie mit allen: eigene Änderungen werden sofort hochgeladen, fremde jede Minute und beim Zurückkehren
zur Seite abgeholt; der jüngere Stand gewinnt. Die Datenbank nimmt nur angemeldete Aufrufe der
Website an – siehe „Datenbank absichern“.

Jeder Eintrag hat die Knöpfe **Bearbeiten** und **Löschen**. Bearbeiten öffnet das Formular mit den
vorhandenen Angaben; es lässt sich gezielt eine Angabe ändern oder ergänzen (etwa „Treffpunkt Deck 3“ oder die
Uhrzeit, sobald sie an Bord bekannt ist), alles andere bleibt. „Was“ und „Hinweise“ dürfen mehrere Zeilen
haben, die Felder wachsen beim Tippen mit. Die Uhrzeit wird frei eingetippt („9“, „9.15“, „9 Uhr“) und zu
„09:00“ bzw. „09:15“ vereinheitlicht. Hat jemand anderes geändert, steht „geändert von“
beim Eintrag. Löschen fragt vorher nach. Einträge aus `data/ausfluege.json` sind nur über die Datei änderbar.
Bewusst gibt es keine Code-Sperre fürs Eintragen: Hinweise der Familie (etwa „Unbedingt die Altstadt
besichtigen“) sind erwünscht, Unpassendes wird einfach gelöscht.

Unter der Ausflugsliste steht der Stand des Abgleichs („Geteilt mit allen · 3 Einträge · abgeglichen
16:40“) samt Knopf **Jetzt abgleichen**; scheitert das Speichern, nennt die Zeile den Grund in
Worten (z. B. verweigerter Zugriff, wenn die Datenbank-Regeln Schreiben verbieten). Das Feld
„Eingetragen von“ merkt sich den Vornamen im Browser, damit alle sehen, wer einen Ausflug eingetragen
hat. Häfen, die mehrfach angelaufen werden (Civitavecchia, Savona, Marseille …), haben je Anlauf eine
eigene Seite mit eigener Ausflugsliste; ein Hinweis auf der Seite nennt Tag und Datum und verlinkt die
anderen Anläufe.

Ob der Schutz greift, prüft die Action **Gemeinsamen Speicher prüfen** (Actions → Run workflow):
Ohne Anmeldung muss die Datenbank jeden Zugriff abweisen, mit anonymer Anmeldung müssen Lesen und
Schreiben eines Probeeintrags gelingen. Sie schlägt fehl, solange die Datenbank offen ist.

## Datenbank absichern

Die Website meldet sich bei Firebase anonym an (ohne Konto, ohne Eingabe) und schickt das
Anmelde-Token bei jedem Zugriff mit. Die Regeln in `database.rules.json` lassen nur solche Aufrufe
zu, nur auf die Bereiche `notes`, `excursions`, `visits`, `push` und `pos`, und prüfen Form und Größe jedes
Eintrags. Hartes Löschen und das Überschreiben ganzer Listen sind gesperrt.

Einmalig in dieser Reihenfolge einrichten:

1. **Firebase-Konsole → Authentication → Sign-in method → Anonym** aktivieren.
2. **Projekteinstellungen → Allgemein → Web-API-Schlüssel** kopieren und in `data/sync.json` als
   `apiKey` eintragen. Der Schlüssel ist kein Geheimnis; er darf im Repository stehen.
3. **Google-Cloud-Konsole → APIs & Dienste → Anmeldedaten →** diesen Schlüssel öffnen,
   „Websites“ wählen und `schnitzhoferpeter.github.io/*` eintragen. Damit nimmt Google
   Anmeldungen nur noch von der Website an.
4. Seite neu laden und prüfen, dass unter einem Ausflug „Geteilt mit allen“ steht.
5. **Realtime Database → Regeln:** Inhalt von `database.rules.json` einfügen und veröffentlichen.
6. Action **Gemeinsamen Speicher prüfen** starten – alle Zeilen müssen grün sein.

Erst mit Schritt 5 ist die Datenbank geschlossen; davor arbeitet die Seite wie bisher. Grenze des
Schutzes: Eine öffentliche Seite ohne Login kann ihre Besucher nicht ausweisen. Wer die Seite
gezielt nachbaut, kann sich ebenfalls anonym anmelden – dann aber nur einzelne, formgeprüfte
Einträge lesen und schreiben. Wer mehr will, schaltet in Firebase zusätzlich App Check ein.

## Besucherauswertung

Der Knopf **Besucher** (Direktlink `index.html#besucher`) zeigt Besucher heute, in den letzten
7 und 30 Tagen und insgesamt, die Besucher je Tag, die Herkunft nach Ländern, Gerätearten und die
Zahl der App-Installationen. Gezählt wird in der eigenen Datenbank unter `visits/<Tag>/<Kennung>`;
ein Aufruf zählt neu, wenn der letzte länger als 30 Minuten her ist.

Ein Besucher ist ein Browser auf einem Gerät, erkannt an einer zufälligen Kennung im Browser.
Die Herkunft ist das Land der am Gerät eingestellten Zeitzone (`data/zonen.json`, aus der
IANA-Zeitzonendatenbank) – die Seite fragt dafür keinen fremden Dienst und speichert weder Namen
noch IP-Adressen. Wer an Bord die Seite öffnet, erscheint dort, wo das Schiff gerade ist.

## Routenänderungen

- **30. Sep. 2026 (MyCosta, Buchungsdetails):** Liegezeiten laut Costa-Reiseroute übernommen – New York
  Ankunft 07:00 (statt 08:00), Puntarenas 06:00 (statt 08:00), Rabaul 07:00–15:00 (statt 08:00–16:00),
  Nha Trang 09:30–20:30 (statt 10:00–20:00), Singapur Ankunft 07:00 (statt 08:00), Colombo 09:00–20:00
  (statt 10:00–19:00), Durban Ankunft 07:30 (statt 08:00). Alle übrigen 46 Anläufe stimmen mit MyCosta überein.
- **24. Aug. 2026 (Costa über e-hoi):** Der Anlauf Cristóbal/Colón am 19.12. entfällt. Stattdessen
  Durchfahrt Panamakanal 08:00–19:00, anschließend Panama-Stadt mit Ankunft 21:00, Übernachtung
  und Abfahrt am 20.12. um 19:00. Der 21.12. bleibt Seetag, Puntarenas am 22.12. unverändert.
  Die Durchfahrt ist in den Daten mit `transit:true` markiert und zählt nicht als Anlauf.

## Daten pflegen

Fahrplan und Hafeninhalte stehen in `index.html` im Array `CALLS`:

```js
{n:"Suva", tz:"Pacific/Fiji", c:"Fidschi", r:"Südsee", lat:-18.141, lon:178.442,
 d1:61, d2:61, arr:"08:00", dep:"18:00",
 w:"Suva",                       // Wikipedia-Titel für das Bild
 t:"Kurzbeschreibung …",
 h:["Sehenswürdigkeit 1", "…"],
 note:"optionaler Hinweis"}      // optional
```

`arr`/`dep` sind **Ortszeiten**; `tz` ist die IANA-Zeitzone und wird für alle
Uhrzeiten- und Prognoserechnungen gebraucht. `d1`/`d2` sind Reisetage (Tag 1 = 24. Nov 2026).

Quellen: Kartenkacheln Esri World Ocean (Ersatz: OpenStreetMap), Wetter [Open-Meteo](https://open-meteo.com),
Bilder Wikipedia/Wikimedia Commons, Schiffsdaten Costa Deliziosa (IMO 9398917, MMSI 247282900).

## Fotobuch

Der Knopf **Fotobuch** (Direktlink `index.html#fotobuch`) öffnet eine Druckansicht im Format A4: Titel mit
Routenskizze, die Reise in Zahlen und alle Häfen der Reihe nach mit Landausflügen. Je Hafen lassen sich ein
Höhepunkt (Text, wird mit allen geteilt) und Fotos ergänzen. „Drucken / als PDF sichern“ erzeugt über den
Druckdialog des Browsers die PDF-Datei.

Fotos werden auf 1800 px verkleinert und bleiben nur auf dem Gerät, auf dem sie hinzugefügt wurden – das Buch
also am Ende auf einem Gerät zusammenstellen. FindPenguins lässt sich nicht automatisch auslesen (privater
Trip, keine Schnittstelle); Texte und Bilder von dort werden von Hand übernommen.

## Ideen für später

- Foto- und Postkartengalerie je Hafen (Bilder aus SharePoint oder OneDrive einbetten)
- Push-Nachricht oder E-Mail, sobald das Schiff einen Hafen erreicht oder verlässt
- Kostenübersicht je Hafen (Landausflüge, Taxi, Souvenirs)
- Bordprogramm-PDF je Tag hinterlegen
- Gemeinsames Gästebuch: Nachrichten der Familie, die an Bord lesbar sind
