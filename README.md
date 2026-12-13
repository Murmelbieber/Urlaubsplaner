# Päckliste

Reise-App für die ganze Familie. Pro Reise gibt es eine Übersicht und mehrere Module; die Packliste ist eines davon.

## Module

| Modul | Was es kann | Quelle |
|---|---|---|
| Übersicht | Countdown, Kacheln mit dem Wichtigsten aus allen Modulen, geplante Module | – |
| Packliste | Nach Ort, Reisedauer, Wetter und Mitreisenden. Gemeinsame Sachen (Zahnpasta, Reiseapotheke, Adapter …) nur einmal, einer Person zugeteilt | Open-Meteo |
| Wetter | Jetzt am Ziel, 7-Tage-Vorhersage, Ortszeit und Zeitverschiebung, Wetter im Reisezeitraum (bis 16 Tage Vorhersage, danach Schätzung aus dem Vorjahr) | Open-Meteo (ohne Schlüssel) |
| Reisehinweise | Reise- und Sicherheitshinweise des Auswärtigen Amts für das Zielland, mit Warnstufe und aufklappbaren Abschnitten | [AA Open Data](https://www.auswaertiges-amt.de/de/open-data-schnittstelle/736118) |
| Währung | Live-Kurs, Umrechner in beide Richtungen, Spickzettel, Tipps zu Bargeld und Karte | [ExchangeRate-API Open Access](https://www.exchangerate-api.com) (ohne Schlüssel) |

Reisehinweise und Kurse holt der Server und speichert sie zwischen (6 bzw. 12 Stunden). Fällt die Quelle aus, zeigt die App den letzten Stand.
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
9. **Reisedokumente**: Pässe, Visa, Tickets und Buchungsbestätigungen sicher ablegen und mit Mitreisenden teilen. Braucht Anmeldung und verschlüsselte Ablage.
10. **Reiseplan**: Route mit Zwischenstopps, Verkehrsmitteln (Flug, Zug, Bus, Transfer), Übernachtungen und Hotelreservierungen, verknüpft mit den Dokumenten.

## Aufbau

- `server.js`: liefert die Oberfläche aus, speichert alles in `$DATA_DIR/db.json`, Endpunkte `/api/reisehinweise/:land` und `/api/kurse/:währung`
- `lib/external.js`: Abruf, Zwischenspeicher und HTML-Bereinigung für externe Quellen
- `public/core.js`: gemeinsame Helfer, Modul-Liste (`MODULES`), Reise-Kopf mit Modul-Navigation
- `public/modules/*.js`: ein Modul pro Datei mit `render(tripId)`; neues Modul dort anlegen, in `MODULES` auf `ready: true` setzen und in `app.js` eintragen
- Startort: Ägypten (Hurghada). Neue Orte unter „Orte“ mit Ortssuche, Eigenschaften und eigenen Gegenständen.
- Keine Anmeldung: nur im Heimnetz betreiben.

## Herunterladen
- Neueste Version als ZIP: [urlaubsplaner-main.zip](https://github.com/Murmelbieber/urlaubsplaner/archive/refs/heads/main.zip)
- Oder mit Git: `git clone https://github.com/Murmelbieber/urlaubsplaner.git`

## Starten
Node 20+: `PORT=8080 DATA_DIR=./data node server.js` (keine npm-Abhängigkeiten)
Docker: `docker compose up -d --build`
systemd (LXC): Dateien nach /opt/paeckliste, `paeckliste.service` nach /etc/systemd/system, `systemctl enable --now paeckliste`

## Update von v1
Dateien ersetzen (inkl. neuem Ordner `lib/` und `public/modules/`), Dienst neu starten. Die Daten bleiben; beim Start bekommt der Ort Ägypten Land, Währung und Geld-Hinweise nachgetragen. Der Server braucht ausgehenden Zugriff auf `www.auswaertiges-amt.de` und `open.er-api.com`.

Tests: `npm test`
