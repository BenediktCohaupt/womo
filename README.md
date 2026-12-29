# Womo

App für ein Wohnmobil Forster T 745 EF mit 4,1 t: Abfahrt-Checklisten, Bedienung mit drehbaren 3D-Modellen, Routen, Maut und Tempo je Land, Stellplätze.

**App öffnen:** https://benediktcohaupt.github.io/womo/

## Auf dem iPhone installieren
Safari → App öffnen → Share → „Add to Home Screen“. Danach startet sie auch ohne Netz.

## Abgleich zwischen Geräten (optional)
Ohne Schlüssel speichert die App nur auf dem Gerät.
1. Privates Repository `womo-daten` anlegen.
2. Schlüssel erstellen: https://github.com/settings/personal-access-tokens/new
   - Repository access: **Only select repositories** → `womo-daten`
   - Permissions → **Contents: Read and write**, mit Ablaufdatum
3. In der App: Optionen → Abgleich zwischen Geräten → Schlüssel einfügen → **Verbinden**. Auf jedem Gerät einmal.

## Bedienung
- Vom linken Rand nach rechts wischen, `←` oder der aktive Tab: eine Stufe zurück
- Blätter nach unten ziehen oder `×`: schließen
- Im Bauteil den Text seitlich wischen oder `‹ ›`: voriges, nächstes Bauteil

## Dateien
- `index.html` Aufbau und Gestaltung, `app.js` Oberfläche, `daten.js` Inhalte, `drei.js` 3D-Ansicht, `sync.js` Abgleich
- `laender.json` Ländergrenzen (Natural Earth), `m/` Modelle (`.bin` = gepacktes GLB) mit vorberechnetem Licht (`.webp`), `lib/` three.js 0.170 (MIT), meshoptimizer (MIT)
- `sw.js` startet immer aus dem gespeicherten Stand. Bei jeder Änderung `APP` hochzählen, sonst kommt sie nie an. `MOD` nur hochzählen, wenn sich etwas in `m/` oder `lib/` ändert (6 MB). Neue Fassungen übernimmt die App beim Öffnen selbst.
- `ARBEITSPROTOKOLL.md` Auftrag, Entscheidungen, offene Punkte

Regeln und Preise: Stand Dezember 2026, ohne Gewähr. Die Modelle zeigen den üblichen Aufbau. Es gelten Schilder, Behörden und die Anleitungen der Hersteller.
