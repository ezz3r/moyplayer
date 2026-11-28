# MoyPlayer

Clip-Player für OBS-Clips unter Windows. Nimmt selbst nichts auf.

## Funktionen

- Zeigt alle Videos aus `Videos\Clips` (weitere Ordner in den Einstellungen). Neue Clips erscheinen
  automatisch, Unterordner werden zu Spielen/Kategorien.
- Vorschaubilder, Abspielen beim Überfahren mit der Maus, Gruppierung nach Tag
- Suche, Sortierung, Favoriten, eigene Titel, Tags
- Mehrfachauswahl (Strg/Umschalt + Klick), Löschen in den Papierkorb, Datei oder Pfad kopieren,
  Clips per Drag and drop zum Beispiel nach Discord ziehen, im Explorer zeigen

Titel, Favoriten und Tags liegen in `%APPDATA%\MoyPlayer`. Die Videodateien werden nie verändert.
Sie hängen am Dateipfad: Wird eine Datei außerhalb der App verschoben oder umbenannt, gehen sie für
diesen Clip verloren.

## Tastatur

| Taste                     | Aktion                                  |
| ------------------------- | --------------------------------------- |
| Leertaste, K              | Abspielen / Pause                       |
| Links / Rechts            | 5 Sekunden zurück / vor                 |
| J / L                     | 10 Sekunden zurück / vor                |
| Komma / Punkt             | Ein Bild zurück / vor                   |
| Umschalt + Links / Rechts | Vorheriger / nächster Clip (auch P / N) |
| Hoch / Runter             | Lautstärke                              |
| M / R / F                 | Stumm / Wiederholen / Vollbild          |
| Minus / Plus              | Geschwindigkeit                         |
| S / F2 / Entf             | Favorit / Titel und Tags / Löschen      |
| Esc                       | Zurück                                  |
| Strg + F, Strg + A        | Suchen, alle auswählen (Übersicht)      |
| Strg + B, Strg + Komma    | Seitenleiste, Einstellungen (Übersicht) |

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

- `MoyPlayer-Setup.exe`: Installer
- `MoyPlayer-Portable.exe`: läuft ohne Installation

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
