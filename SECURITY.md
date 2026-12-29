# Sicherheit

Statische Web-App ohne eigenen Server. Sie verbindet sich nur mit `api.github.com`, und nur wenn der Abgleich eingerichtet ist. Andere Seiten (Karten, Lkw-Router) öffnen sich als Link.

- **Anfragen:** höchstens 5 je Sekunde, bei 429/503 höchstens 3 Wiederholungen, Zeitlimit 45 s. Änderungen werden 1,5 s gesammelt.
- **Eingaben:** Speicher, Abgleich und eingefügte Sicherungen laufen durch `cleanS` (nur bekannte Felder, begrenzte Längen und Zahlen). Fremde Texte werden mit `esc` maskiert. Eine Content-Security-Policy sperrt alle anderen Dienste und eingebettete Skripte.
- **Schlüssel:** keine im Code. Das GitHub-Token gibt der Nutzer ein, es bleibt im lokalen Speicher und kommt nie in Sicherung oder Abgleich. Empfohlen: Fine-grained, nur `womo-daten`, nur Contents, mit Ablaufdatum.
- **Abgleich:** Jeder Eintrag wird einzeln zusammengeführt. „Rückgängig“ nimmt nur die eigene Änderung zurück.
- **Beschädigter Speicher:** Unbrauchbare Daten führen zu einem leeren Start, nicht zu einem Absturz.
- **Keine fremden Anfragen beim Öffnen:** keine Schriften, Statistik, Cookies oder eingebetteten Karten. Gespeichert wird nur, was der Nutzer einträgt.
- **Gemeinsamer Speicher:** Alle Apps unter `benediktcohaupt.github.io` teilen sich Speicher und Caches. Diese App nutzt nur `womo.*` und `womo-app-*`.
