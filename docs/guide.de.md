# StlJam-Handbuch

[English](guide.md) · [Español](guide.es.md) · [Português (Brasil)](guide.pt-BR.md) · [Français](guide.fr.md) · [Deutsch](guide.de.md) · [简体中文](guide.zh-Hans.md)

Prüfe Bauteile und Baugruppen im Browser. Jeder Kommentar speichert Version und Ansicht und zeigt dem Agenten, wo er das CAD-Modell ändern soll.

## Installation und erstes Review

Installiere [Node.js](https://nodejs.org/) ab Version 24. Probiere das Getriebe ohne Agenten aus.

```sh
npx -y @satang2/stljam@latest demo
```

Öffne den Link aus dem Terminal. Unter **Hilfe** → **Sprache** speichert der Browser deine Sprachwahl. Namen und Kommentare bleiben im Original. Mit **Modelle laden** öffnest du STL, 3MF oder GLB mit eingebetteten Ressourcen.

1. Wähle Housing und dann **Auswahl isolieren**. Ein Klick auf den Hintergrund hebt die Auswahl auf.
2. Verschiebe die Ebene unter **Schnitt**. Klicke mit **Messen** auf zwei Oberflächen. Prüfe exakte Maße im CAD, da die Messung auf dem Netz erfolgt.
3. Nutze **Punkt** oder ziehe mit **Bereich** einen Rahmen auf. Schreibe „Verstärke diese Wand nach außen, ohne die Innenfläche zu verschieben.“ Drücke die Eingabetaste oder wähle **Kommentar hinzufügen**.
4. Prüfe die Liste, bearbeite oder lösche Notizen und wähle **Review senden**. Erzeuge die zweite Demoversion mit folgendem Befehl.

```sh
npx -y @satang2/stljam@latest demo --next
```

**Vergleichen** synchronisiert Kameras, Schnitt und gemeinsame Teile. Die Wandstärke steigt von 2 auf 2,8 mm. Öffne den Kommentar in v1, um Ansicht und Bildschirmfoto aufzurufen.

Mit diesem Befehl startest du 0.1.11 direkt von GitHub. Hänge für v2 `--next` an.

```sh
npx -y https://github.com/satang/stljam/releases/download/v0.1.11/satang2-stljam-0.1.11.tgz demo
```

## Teile und Anmerkungen

Hefte Teile oder Gruppen an. Verschiebe sie am Griff oder mit ↑ und ↓. Passe den Trenner mit ← und → an. Ein gelber Punkt kennzeichnet Änderungen. Du kannst geänderte Teile isolieren, die vorige Ansicht wiederherstellen und Sichtbarkeitsänderungen rückgängig machen.

Beim Kommentieren sichtbarer Teile bleibt die Liste im Kommentar erhalten. Das Auge am Kommentar steuert dessen Anmerkungen. Das Auge neben **Kommentare** bietet **Alle Anmerkungen ausblenden** oder **Alle Anmerkungen einblenden**. Beim Versionswechsel entfallen veraltete IDs. Die gespeicherte Zielansicht hat Vorrang.

Markiere mit **Malen** Oberflächen durch Ziehen. Unter **Zeichnen** nutzt der Stift die Schnittebene oder eine zur Kamera ausgerichtete Ebene durch den ersten Punkt. Pfeile zwischen Oberflächen verbinden 3D-Punkte. Speichere bis zu vier Ansichten pro Kommentar. Ziehe mit der rechten Maustaste zum Drehen, zusätzlich mit Umschalt zum Verschieben. Das Mausrad zoomt. Schnittfüllungen sind virtuell. Miss auf echten Flächen, um CAD-Flächen zuzuordnen.

## Agenten verbinden

Wähle den Befehl für deinen Agenten, ersetze den Pfad durch den absoluten Projektpfad und starte eine neue Sitzung. Windows-Beispiel `C:\CAD\Gearbox`.

**Codex**

```sh
codex mcp add stljam -- npx -y @satang2/stljam@latest mcp --workspace "/absolute/path/to/cad-workspace"
```

**Claude Code**

```sh
claude mcp add --transport stdio stljam -- npx -y @satang2/stljam@latest mcp --workspace "/absolute/path/to/cad-workspace"
```

Bitte den Agenten, die Baugruppe zu öffnen, den Link zu teilen und auf Feedback zu warten. Bei **Agent wartet auf Feedback** erhält er die Einreichung direkt. Andernfalls nutze **Nachricht kopieren** und füge den Text im Chat ein.

**Einreichung korrigieren** öffnet eine Kopie. **Korrektur senden** ersetzt die Runde, **Korrektur verwerfen** behält das Original. Nach dem Entfernen aller Kommentare kannst du die Einreichung zurückziehen. **Weiteres Feedback hinzufügen** eröffnet eine separate Runde für dieselbe Version.

## Baugruppe veröffentlichen

Speichere das Beispiel als `manifest.json` neben den beiden STL-Dateien. Exportiere jede Instanz einzeln und behalte die IDs bei. Pfade beziehen sich auf das Manifest. Nutze `group` für Gruppen und `source` für den Verweis auf das bearbeitbare Original.

```json
{
  "parts": [
    { "id": "housing", "label": "Housing", "file": "housing.stl", "units": "mm", "upAxis": "Z", "source": "gearbox.FCStd#Body", "group": ["Gearbox", "Enclosure"] },
    { "id": "lid", "label": "Lid", "file": "lid.stl", "units": "mm", "upAxis": "Z", "source": "gearbox.FCStd#Body001", "group": ["Gearbox", "Enclosure"] }
  ]
}
```

Veröffentliche v1, lies das Feedback und führe den letzten Befehl erst nach CAD-Änderung und erneutem Export aus.

```sh
npx -y @satang2/stljam@latest publish gearbox manifest.json --workspace "/absolute/path/to/cad-workspace" --title "Gearbox" --request gearbox-v1
npx -y @satang2/stljam@latest feedback gearbox
npx -y @satang2/stljam@latest publish gearbox manifest.json --workspace "/absolute/path/to/cad-workspace" --base 1 --request gearbox-v2 --note "Thickened the left wall outward."
```

Der Server lauscht auf `127.0.0.1`. Verwende für Viewer und Agent denselben Port und Datenordner. Aufnahmen und Versionen liegen in `~/.stljam`. Starte den Server nach Updates neu. Unter **Hilfe** kopiert **Systeminfos kopieren** die Daten für einen Fehlerbericht. Prüfe sie vor der Weitergabe.
