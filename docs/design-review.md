## Design review: moyplayer

Stand: 28.11.2026. Geprüft mit dem Skill
[apple-design](https://github.com/dickwu/apple-design-skill) (Commit `ab027f0`): Electron auf
Windows, macOS-Optik bei Windows-Konventionen. Grundlage sind der Quellcode und Screenshots aus
Electron unter WSL mit Testvideos. Mica, Fensterknöpfe und Screenreader unter Windows sind nicht
geprüft.

### Summary

**Good.** Aufgabe der App: OBS-Clips schnell finden und ansehen. Die Clips sind der Inhalt, die
Bedienung liegt als ruhige Ebene darüber; Erkennungsmerkmal ist das nach Tagen gruppierte Raster
mit Amber als einzigem Akzent. Keine offenen Critical- oder High-Befunde.

### Umgesetzt

| Stufe    | Befund                                               | Richtlinie                                              | Änderung                                              |
| -------- | ---------------------------------------------------- | ------------------------------------------------------- | ----------------------------------------------------- |
| Critical | Leertaste auf fokussiertem Button steuerte das Video | `accessibility.md`: "keyboard alone to navigate"        | Button behält die Leertaste                           |
| Critical | "Löschen" im Menü 4,45:1, leere Slider-Spur 1,55:1   | `accessibility.md`: Kontrast-Mindestwerte               | Neue Farben, `test/contrast.test.ts` prüft sie        |
| High     | Slider-Trefferfläche 16 px                           | `accessibility.md`: macOS 28x28 pt, minimal 20x20       | 28 px                                                 |
| High     | Einstellungen fokussierten zuerst "Ordner entfernen" | Eigene Einschätzung                                     | Fokus auf "Fertig"                                    |
| High     | Player-Titel über hellem Video schlecht lesbar       | `accessibility.md`: Kontrast                            | Stärkere Abdunkelung, helle Schrift                   |
| Medium   | Auswahlleiste am unteren Fensterrand                 | `layout.md`: "Avoid placing controls ... at the bottom" | Auswahl in der Toolbar                                |
| Medium   | Seitenleiste nicht ausblendbar, Einstellungen unten  | `sidebars.md`: "Consider letting people hide"           | Strg+B, Zahnrad oben                                  |
| Medium   | Kontextmenü ohne Pfeiltasten                         | `accessibility.md`: Tastaturbedienung                   | Pfeile, Pos1, Ende                                    |
| Medium   | Hover-Video trotz reduzierter Bewegung               | `accessibility.md`: "Let people control ... playback"   | Keine Vorschau                                        |
| Medium   | Suche in leerer Ansicht verwarf den Suchtext         | `search-fields.md`: "Default to a broader scope"        | "In allen Clips suchen"                               |
| Medium   | Umpacken ohne Fortschrittsanzeige                    | `progress-indicators.md`                                | `<progress>`                                          |
| Medium   | "Favorit umschalten" sagte nicht, was passiert       | `writing.md`: "Be action oriented"                      | Hinzufügen oder Entfernen                             |
| Medium   | Kein Material, Leisten verdrängten Video und Raster  | `liquid-glass.md`, `layout.md`: scroll edge effect      | Glas nur auf der Bedienebene, Video füllt das Fenster |
| Low      | App-Name in der Seitenleiste, "Zurück" als Text      | `toolbars.md`: Standard-Zurück ohne Text                | Entfernt bzw. nur Symbol                              |

### Bewusst nicht umgesetzt

| Punkt                            | Grund                                                                                   |
| -------------------------------- | --------------------------------------------------------------------------------------- |
| Menüleiste                       | macOS-Konvention; unter Windows hat die App Toolbar, Kontextmenü und Kürzel             |
| Helles Erscheinungsbild          | `dark-mode.md`: dauerhaft dunkel ist für Medien-Viewer vertretbar                       |
| SF Pro und SF Symbols            | Apple-Lizenz; Segoe UI Variable und eigene Symbole                                      |
| Löschen ohne Rückfrage           | `alerts.md` rät bei widerrufbaren Aktionen ab; die App kann aber nicht wiederherstellen |
| Klares Glas über dem Video       | Zeiten und Symbole wären über hellen Szenen unlesbar; dichteres Glas                    |
| Textgröße nach Systemeinstellung | Windows-Anzeigeskalierung wirkt; die separate Textgröße ist nicht geprüft               |

### What works

- Raster nach Tagen, Dauer auf dem Vorschaubild, Vorschau beim Überfahren
- Ein Akzent für Primäraktion, Auswahl, Favorit und Fortschritt
- Favoriten als gefüllter Stern, nicht nur als Farbe
- Fallbacks für reduzierte Transparenz, erhöhten Kontrast und reduzierte Bewegung
