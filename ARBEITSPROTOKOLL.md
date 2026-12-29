# Arbeitsprotokoll

## Auftrag
App für ein eigenes Wohnmobil (Forster T 745 EF, 4,1 t): nichts bei der Abfahrt vergessen, jedes Gerät bedienen können, Strecken und Plätze finden, die mit 4,1 t gehen.

**Messlatte** (Annahme, aus den Aufträgen abgeleitet)
- Startet und funktioniert ohne Netz.
- Jedes Bauteil ist am Modell gut zu sehen; Zahlen verdecken es nicht, der Rückweg führt zur selben Ansicht.
- Regeln gelten für 4,1 t, nicht für 3,5 t.
- Auf keinen Fall: Einträge verlieren, falsche Sicherheit bei Gas, Strom oder Gewicht vermitteln.

## Getan
- 26.12.2026: erste Fassung, Abgleich über privates Daten-Repository, Design 2
- 27.12.2026: alle Modelle neu, Front nach Vorbild, Zahlen neben dem Modell, Ansicht bleibt erhalten
- 29.12.2026: neue Regeln aus appbuilder, design-check und technik-check
  - Ebenen, Blätter und Bauteile folgen dem Finger, nehmen Schwung mit, lassen sich in der Bewegung greifen
  - Druckzustand überall, eine Bewegungskurve, sanftes Überblenden bei „weniger Bewegung“, volle Flächen bei „weniger Transparenz“
  - 3D-Start: Bilder werden im Hintergrund entpackt und einzeln übergeben (blockierte Zeit im gebremsten Test 5,1 → 3,3 s, längste Sperre 2,1 → 1,4 s; Mittelwerte aus je 3 Läufen ohne Grafikkarte)
  - Updates: 0,3 statt 7 MB, werden beim Öffnen selbst übernommen
  - Unabhängige Zweitmeinung: 12 Funde, alle behoben und nachgestellt (u. a. Ansicht nach Bauteil aus anderem Tab, Doppeltipp, ungespeicherte Eingaben)

## Rechts-Check (29.12.2026)
Technischer Check, keine Rechtsberatung. Stufe A, privat (Annahme): nur eigener Haushalt, `noindex` gesetzt. Beim Öffnen keine Anfrage an fremde Server, keine Cookies, keine Statistik, keine fremden Bilder oder Logos. Wird die App für andere geteilt, braucht sie Name, Anschrift und Datenschutzerklärung.

## Entscheidungen
- Wischgesten laufen über Touch-Ereignisse statt Pointer Events: Nur so lässt sich auf dem iPhone sauber zwischen Scrollen und Ziehen wechseln.
- Am Modell dreht der Finger, geblättert wird deshalb am Text darunter.
- Akzentfarbe Orange, Rot heller als im Standard (Kontrast).
- Mehrere Dateien statt einer: 3D und Abgleich bleiben getrennt lesbar.

## Offen
- Auf einem echten iPhone nicht getestet, WebKit fehlt in der Bauumgebung.
- Abgleich mit echtem Schlüssel nicht getestet.
- Lage von Tür, Klappen und Fenstern am Modell nach Fotos geschätzt.
