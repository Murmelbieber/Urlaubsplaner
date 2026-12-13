# Päckliste

Reise-App für die ganze Familie. Pro Reise gibt es eine Übersicht und mehrere Module; die Packliste ist eines davon.

**Direkt nutzen:** https://murmelbieber.github.io/Urlaubsplaner/

Die App läuft komplett im Browser und speichert alle Daten **nur auf dem Gerät**. Sie funktioniert auch offline (zuletzt geladene Wetterdaten, Reisehinweise und Kurse bleiben verfügbar).

## Als App installieren
- **iPhone/iPad (Safari):** Seite öffnen → Teilen-Symbol → „Zum Home-Bildschirm“.
- **Android (Chrome):** Seite öffnen → Menü ⋮ → „App installieren“ bzw. „Zum Startbildschirm hinzufügen“.
- **Computer (Chrome/Edge):** Installieren-Symbol rechts in der Adressleiste.

Unter **Daten** gibt es eine Sicherung zum Herunterladen und Laden (auch zum Übertragen auf ein anderes Gerät).

## Module

| Modul | Was es kann | Quelle |
|---|---|---|
| Übersicht | Countdown, Kacheln mit dem Wichtigsten aus allen Modulen, geplante Module | – |
| Packliste | Nach Ort, Reisedauer, Wetter und Mitreisenden. Gemeinsame Sachen (Zahnpasta, Reiseapotheke, Adapter …) nur einmal, einer Person zugeteilt | Open-Meteo |
| Wetter | Jetzt am Ziel, 7-Tage-Vorhersage, Ortszeit und Zeitverschiebung, Wetter im Reisezeitraum (bis 16 Tage Vorhersage, danach Schätzung aus dem Vorjahr) | Open-Meteo (ohne Schlüssel) |
| Reisehinweise | Reise- und Sicherheitshinweise des Auswärtigen Amts für das Zielland, mit Warnstufe und aufklappbaren Abschnitten | [AA Open Data](https://www.auswaertiges-amt.de/de/open-data-schnittstelle/736118) |
| Währung | Live-Kurs, Umrechner in beide Richtungen, Spickzettel, Tipps zu Bargeld und Karte | [ExchangeRate-API Open Access](https://www.exchangerate-api.com) (ohne Schlüssel) |

Reisehinweise und Kurse holt die App direkt beim Anbieter und speichert sie auf dem Gerät zwischen (6 bzw. 12 Stunden). Fällt die Quelle aus oder ist man offline, zeigt sie den letzten Stand.
Jeder Ort hat dafür einen Ländercode (z.B. `EG`) und eine Währung (z.B. `EGP`); bei der Ortssuche werden beide ausgefüllt.

## Roadmap

1. ~~**Wetter vor Ort**: aktuelle Lage und Vorhersage für den Reisezeitraum.~~ Erledigt (v2.0)
2. ~~**Hinweise des Auswärtigen Amts**: Reise- und Sicherheitshinweise pro Land, automatisch abgerufen.~~ Erledigt (v2.0)
3. **Elefand-Eintrag**: Erinnerung und vorausgefüllte Daten (Reisende, Ort, Zeitraum) aus der Reise übernehmen, damit die Registrierung schnell geht.
4. **Örtliche Warnungen**: laufend aktualisiert während des Urlaubs, mit Push-Benachrichtigung.
5. **Verhaltensknigge**: Kleidung, Trinkgeld, Fotografieren, Verhalten als Paar in der Öffentlichkeit, Religion und Feiertage.
6. **Öffentlicher Verkehr**: wie man Tickets kauft und bezahlt, Taxi und Ride-Apps, Preise.
7. ~~**Währungskurs**: Live-Kurs, Umrechner, Hinweise zu Bargeld und Karte.~~ Erledigt (v2.0)
8. **Weitere Ideen**: Notrufnummern und Botschaft, Einreise und Visum, Impfungen und Gesundheit, Steckdosen und Spannung, Zeitverschiebung (Ortszeit ist im Wetter-Modul schon drin).
9. **Teilen mit Mitreisenden**: gemeinsame Reise und Packliste auf mehreren Handys. Braucht einen Server oder Sync-Dienst; vorerst läuft die App nur lokal.
10. **Reisedokumente**: Pässe, Visa, Tickets und Buchungsbestätigungen sicher ablegen und mit Mitreisenden teilen. Braucht Anmeldung und verschlüsselte Ablage.
11. **Reiseplan**: Route mit Zwischenstopps, Verkehrsmitteln (Flug, Zug, Bus, Transfer), Übernachtungen und Hotelreservierungen, verknüpft mit den Dokumenten.

## Aufbau

- `docs/`: die ganze App (statische Dateien, von GitHub Pages ausgeliefert)
  - `core.js`: Daten auf dem Gerät (localStorage), Modul-Liste (`MODULES`), Reise-Kopf mit Modul-Navigation
  - `modules/*.js`: ein Modul pro Datei mit `render(tripId)`; neues Modul dort anlegen, in `MODULES` auf `ready: true` setzen und in `app.js` eintragen
  - `sources.js`: Abruf, Zwischenspeicher und HTML-Bereinigung für Auswärtiges Amt und Wechselkurse
  - `sw.js`: Service Worker für Offline-Betrieb; bei Änderungen `VERSION` erhöhen
  - `seed.json`: mitgelieferte Orte (Start: Ägypten, Hurghada)
- `server.js`: optionaler Mini-Webserver, falls man die App im Heimnetz statt über GitHub Pages betreiben will

## Herunterladen
- **Offline-Datei:** [paeckliste-offline.html](https://murmelbieber.github.io/Urlaubsplaner/docs/paeckliste-offline.html) herunterladen (Rechtsklick → „Speichern unter“) und im Browser öffnen. Eine einzige Datei, läuft ohne Internet, ohne Installation und ohne Server. Daten bleiben im Browser auf dem Gerät.
- **Quellcode als ZIP:** [urlaubsplaner-main.zip](https://github.com/Murmelbieber/urlaubsplaner/archive/refs/heads/main.zip) oder `git clone https://github.com/Murmelbieber/urlaubsplaner.git`

Die Offline-Datei wird mit `npm install && npm run build:offline` aus `docs/` neu gebaut.

## Selbst betreiben (optional)
GitHub Pages: Settings → Pages → „Deploy from a branch“, Branch `main`, Ordner `/` (root). Die `index.html` im Hauptordner leitet nach `docs/` weiter; Ordner `/docs` geht genauso.
Node 20+: `PORT=8080 node server.js` · Docker: `docker compose up -d --build`
Für Installation und Offline-Betrieb braucht der Browser HTTPS (oder `localhost`).

## Von der Server-Version (v1/v2.0) umziehen
Auf dem alten Server `http://<server>:8080/api/state` im Browser öffnen und als Datei speichern (oder `db.json` aus dem Datenordner nehmen), dann in der neuen App unter **Daten → Sicherung laden** einlesen.

Tests: `npm test`
