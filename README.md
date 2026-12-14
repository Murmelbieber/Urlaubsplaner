# 🧳 Päckliste – Reise-App

Packliste, Wetter, Reisehinweise und Währung für jede Reise. Gemeinsame Sachen (Zahnpasta, Reiseapotheke, Adapter …) werden nur einmal eingeplant und einer Person zugeteilt. Ägypten ist als erstes Reiseziel mit Infos dabei, weitere Ziele legst du selbst an.

### 👉 App öffnen: **https://murmelbieber.github.io/Urlaubsplaner/**

<img src="qr-code.png" alt="QR-Code zur App Päckliste" width="320">

Einfach den QR-Code mit der Handykamera scannen.

## 📲 Als App auf dem Handy installieren

Die App muss nicht aus einem App Store geladen werden. Sie wird direkt aus dem Browser auf den Startbildschirm gelegt und verhält sich dann wie eine normale App (eigenes Symbol, Vollbild, funktioniert offline).

### iPhone / iPad (Safari)
1. Link oben in **Safari** öffnen (nicht in Chrome oder der WhatsApp/Instagram-Vorschau).
2. Unten auf **Teilen** tippen (Quadrat mit Pfeil nach oben).
3. **„Zum Home-Bildschirm“** wählen und auf **Hinzufügen** tippen.

### Android (Chrome)
1. Link oben in **Chrome** öffnen.
2. Auf **„📲 App installieren“** in der App tippen, oder im Menü **⋮** auf **„App installieren“** bzw. **„Zum Startbildschirm hinzufügen“**.

### Computer (Chrome / Edge)
Auf das Installieren-Symbol rechts in der Adressleiste klicken.

### Offline unterwegs
Beim ersten Öffnen mit Internet speichert die App sich selbst auf dem Gerät. Wenn auf der Startseite „✓ Offline bereit“ steht, funktioniert sie auch ohne Netz. Wetter, Reisehinweise und Kurse zeigen offline den zuletzt geladenen Stand, also die Reise am besten vorher einmal im WLAN öffnen.

### Wo werden meine Reisen gespeichert?
Nur auf deinem Gerät (im Browser-Speicher). Es gibt kein Konto und keine Datenübertragung. Jeder, der die App öffnet, hat seine eigenen Reisen. Unter **Daten** kannst du eine Sicherung herunterladen und auf einem anderen Gerät wieder laden. Wichtig: Auf dem iPhone sind Safari und die installierte App getrennt, nutze am besten nur die installierte App.

### Ohne Installation: eine einzige Datei
[paeckliste-offline.html](https://murmelbieber.github.io/Urlaubsplaner/paeckliste-offline.html) herunterladen (Rechtsklick → „Speichern unter“) und im Browser öffnen. Läuft ohne Internet und ohne Server.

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

## 🛠 Technik
Reine statische Web-App (HTML, CSS, JavaScript) ohne Build-Schritt, als **Progressive Web App (PWA)**, ausgeliefert über GitHub Pages aus dem Hauptordner von `main`.

| Datei | Zweck |
|---|---|
| `index.html`, `style.css`, `app.js` | Die App: Startseite, neue Reise, Personen, Reiseziele, Daten |
| `core.js` | Daten auf dem Gerät (localStorage), Modul-Liste (`MODULES`), Reise-Kopf mit Modul-Navigation |
| `modules/*.js` | Ein Modul pro Datei mit `render(tripId)`; neues Modul dort anlegen, in `MODULES` auf `ready: true` setzen und in `app.js` eintragen |
| `logic.js` | Packlisten-Regeln, Wetter (Open-Meteo), Umrechnung |
| `sources.js` | Auswärtiges Amt und Wechselkurse abrufen, zwischenspeichern, HTML bereinigen |
| `install.js` | „App installieren“, „Offline bereit“, Teilen mit QR-Code |
| `seed.json` | Mitgelieferte Reiseziele (Start: Ägypten, Hurghada) |
| `sw.js` | Service Worker für Offline-Betrieb; bei Änderungen `VERSION` erhöhen |
| `manifest.webmanifest`, `icon*` | Name, Symbol und Farben der installierten App |
| `qr-code.png` | QR-Code mit dem App-Link |
| `paeckliste-offline.html` | Die ganze App in einer Datei, gebaut mit `npm install && npm run build:offline` |
| `server.js`, `Dockerfile` | Optional: App im Heimnetz selbst ausliefern (`node server.js` oder `docker compose up -d --build`) |

**Lokal testen:** `node server.js` starten und http://localhost:8080 öffnen. Tests: `npm test`.

**GitHub Pages einrichten:** Settings → Pages → „Deploy from a branch“, Branch `main`, Ordner `/` (root).

**Von der Server-Version (v1/v2.0) umziehen:** Auf dem alten Server `http://<server>:8080/api/state` öffnen und als Datei speichern, dann in der App unter **Daten → Sicherung laden** einlesen.
