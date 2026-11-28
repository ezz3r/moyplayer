# moyplayer

Clip-Player für OBS-Clips unter Windows. Nimmt selbst nichts auf.

## Funktionen

- **Home:** Dashboard mit Begrüßung und Uhr, Kennzahlen, Listen (neueste, angefangene und
  ungesehene Clips), Wochenvergleich, Rückblick auf ältere Clips, Spielen, Aktivitätskalender,
  Uhrzeiten, zu denen du clippst, und Clips pro Woche. Über **Anpassen** lassen sich die Karten
  verschieben, in der Breite ändern, entfernen und wieder hinzufügen
- **Clips:** alle Videos aus `Videos\Clips` (weitere Ordner in den Einstellungen). Neue Clips
  erscheinen automatisch, jeder Unterordner zählt als Spiel. Filter nach Spiel und Favoriten, Suche,
  Sortierung
- **Zufall:** Zeitraum (alle, 7 oder 30 Tage), Favoriten, ungesehene und Spiele wählen, dann die
  Clips in gemischter Reihenfolge abspielen, mit Zurück und Weiter
- Vorschaubilder, Abspielen beim Überfahren mit der Maus
- Clips schneiden: Anfang und Ende setzen und als neue Datei speichern. Ohne Neukodieren, deshalb
  schnell und verlustfrei, der Anfang liegt aber auf dem Keyframe davor
- Export to clipboard: den Clip oder den gewählten Ausschnitt als Datei von höchstens 20 MB (in den
  Einstellungen änderbar) in die Zwischenablage legen. Größere Clips werden als H.264-MP4 neu
  kodiert, mit der ersten Tonspur
- Favoriten, eigene Titel, Tags, Mehrfachauswahl (Strg/Umschalt + Klick), Löschen in den Papierkorb,
  Datei oder Pfad kopieren, Drag and drop zum Beispiel nach Discord, im Explorer zeigen
- **Einstellungen:** Startseite, Autostart, Weiterlaufen im Hintergrund, Akzentfarbe, Kartengröße,
  Wiedergabe, Clip-Ordner und Speicher

Titel, Favoriten und Tags liegen in `%APPDATA%\moyplayer`. Vorhandene Videodateien werden nie verändert.
Sie hängen am Dateipfad: Wird eine Datei außerhalb der App verschoben oder umbenannt, gehen sie für
diesen Clip verloren.

## Tastatur

| Taste                     | Aktion                                  |
| ------------------------- | --------------------------------------- |
| Leertaste, K              | Abspielen / Pause                       |
| Links / Rechts            | Zurück / vor (3, 5 oder 10 Sekunden)    |
| J / L                     | 10 Sekunden zurück / vor                |
| Komma / Punkt             | Ein Bild zurück / vor                   |
| Umschalt + Links / Rechts | Vorheriger / nächster Clip (auch P / N) |
| Hoch / Runter             | Lautstärke                              |
| M / R / F                 | Stumm / Wiederholen / Vollbild          |
| Minus / Plus              | Geschwindigkeit                         |
| I / O                     | Schneiden: Anfang / Ende setzen         |
| E                         | Export to clipboard                     |
| S / F2 / Entf             | Favorit / Titel und Tags / Löschen      |
| Esc                       | Zurück                                  |
| Strg + F, Strg + A        | Suchen, alle auswählen (Übersicht)      |
| Strg + 1, Strg + 2        | Home, Clips                             |
| Strg + 3                  | Zufall                                  |
| Strg + Komma              | Einstellungen                           |

## Windows-Installer bauen

### Aus WSL (mit Docker)

Benötigt ein laufendes Docker. Der erste Lauf lädt das Image `electronuserland/builder:wine`.

```bash
npm run dist:wsl
```

### Unter Windows

Benötigt [Node.js](https://nodejs.org) 22.12 oder neuer **unter Windows**. Das Projekt muss auf
einem Windows-Laufwerk liegen, und `node_modules` aus WSL/Linux darf nicht mitkopiert werden.

```powershell
npm install
npm run dist
```

Ergebnis in `dist\`:

- `moyplayer-Setup.exe`: Installer
- `moyplayer-Portable.exe`: läuft ohne Installation

Die Dateien sind nicht signiert. Windows SmartScreen warnt deshalb beim ersten Start
(„Weitere Informationen“, dann „Trotzdem ausführen“). Bricht der Build unter Windows mit
`Cannot create symbolic link` ab, in den Windows-Einstellungen den Entwicklermodus einschalten.

Das mitgelieferte FFmpeg steht unter der GPL. Beachte das, falls du die App weitergibst.

## Entwicklung

```bash
npm install
npm run dev
```

Prüfen: `npm run typecheck`, `npm run lint`, `npm test`.
