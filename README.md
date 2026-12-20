# StlJam

[English](docs/guide.md) · [Español](docs/guide.es.md) · [Português (Brasil)](docs/guide.pt-BR.md) · [Français](docs/guide.fr.md) · [Deutsch](docs/guide.de.md) · [简体中文](docs/guide.zh-Hans.md)

**Show your AI agent exactly what to change in a 3D model.**

“Make this wall thicker.” Which wall? With StlJam, you can point to it on the model, add a measurement or a note, and send that exact view with your feedback. When the agent publishes a revision, open the same link and compare it with the original.

StlJam runs locally in your browser and opens STL, 3MF, and GLB files. [Try the included gearbox demo](#quick-start) to mark up a model and compare two versions. The demo works without an AI agent.

![StlJam showing a sectioned gearbox, marked geometry, and review comments](docs/images/gearbox-review.png)

## How it works

1. **Open a model.** Load your own files or review a preview your agent exported from CAD.
2. **Show what you mean.** Isolate a part, cut through it, mark a surface, or measure a gap. Sketch a proposed shape with Pencil or draw a 3D arrow to indicate a direction. Your comment keeps the camera views and annotations as you orbit.
3. **Send feedback and compare.** Submit your notes together. A connected agent can pick them up, edit the CAD source, and publish a new preview at the same link. The earlier version and its comments stay available.

See the [user guide](docs/guide.md) and the [GitHub wiki](https://github.com/satang/stljam/wiki) for more examples.

The interface is available in English, Spanish, Brazilian Portuguese, French, German, and Simplified Chinese. Change it under **Help → Language**.

## Quick start

The npm package is [@satang2/stljam](https://www.npmjs.com/package/@satang2/stljam). The command is still `stljam`. To pin this release, replace `@latest` with `@0.1.11`.

Install [Node.js 24 or later](https://nodejs.org/), then open the included gearbox demo:

```sh
npx -y @satang2/stljam@latest demo
```

Open the URL printed by the command. Choose **Load models** to review your own files, or try **Section**, **Point**, **Region**, and **Measure** on the demo. Choose **Add comment** to save a note, then **Submit review** to send the batch. To publish the edited demo housing, run:

```sh
npx -y @satang2/stljam@latest demo --next
```

The same page opens v2. **Compare** links the cameras, section plane, and part visibility. Open a comment on v1 to recover its saved view, annotation, and measurement. The demo thickens one wall outward from 2 to 2.8 mm while preserving its inner face.

To run 0.1.11 directly from GitHub, use the release archive. Append `--next` to the same command for v2.

```sh
npx -y https://github.com/satang/stljam/releases/download/v0.1.11/satang2-stljam-0.1.11.tgz demo
```

You can also install the versioned tarball from [GitHub Releases](https://github.com/satang/stljam/releases) with `npm install --global ./satang2-stljam-VERSION.tgz` and run `stljam demo`.

## Connect an agent

Register StlJam once with your agent. Set `--workspace` to the absolute path of the folder containing your CAD files.

**Codex**

```sh
codex mcp add stljam -- npx -y @satang2/stljam@latest mcp --workspace "/absolute/path/to/cad-workspace"
```

**Claude Code**

```sh
claude mcp add --transport stdio stljam -- npx -y @satang2/stljam@latest mcp --workspace "/absolute/path/to/cad-workspace"
```

On a new connection, npx resolves the npm `latest` tag and caches the package locally. The viewer starts on the first review tool call and closes when the last agent session using it disconnects. Saved reviews reopen at the same URLs. Run `npx -y @satang2/stljam@latest start` to keep the viewer running after closing your agent. An already running viewer keeps its current version until restarted.

For development, clone the repository and register `node "/absolute/path/to/stljam/src/server/cli.mjs" mcp --workspace "/absolute/path/to/cad-workspace"` as the server command in place of npx.

The examples use a POSIX path. In PowerShell, replace the workspace argument with a Windows path such as `"C:\CAD\Gearbox"`. Start a new agent session after adding the server. Give the agent the [StlJam workflow](skills/stljam/SKILL.md) or try this prompt:

> Open my assembly in StlJam and reuse existing exports where possible. Share the review link and wait for my feedback. If the preview changes, publish the revision to the same link.

When the page says **Agent listening**, submitting the review returns the batch to the waiting agent in its current turn. If it has finished waiting, select **Copy message** and paste it into your agent chat. The message points the agent to the exact submitted batch.

## Publish an assembly

Use one preview file per selectable part or instance. A manifest preserves names, units, placement, and source references to the editable geometry.

```json
{
  "parts": [
    { "id": "housing", "label": "Housing", "file": "housing.stl", "units": "mm", "upAxis": "Z", "source": "gearbox.FCStd#Body", "group": ["Gearbox", "Enclosure"] },
    { "id": "lid", "label": "Lid", "file": "lid.stl", "units": "mm", "upAxis": "Z", "source": "gearbox.FCStd#Body001", "group": ["Gearbox", "Enclosure"] }
  ]
}
```

```sh
npx -y @satang2/stljam@latest publish gearbox manifest.json --workspace "/absolute/path/to/cad-workspace" --title "Gearbox" --request gearbox-v1
npx -y @satang2/stljam@latest feedback gearbox
npx -y @satang2/stljam@latest publish gearbox manifest.json --workspace "/absolute/path/to/cad-workspace" --base 1 --request gearbox-v2 --note "Thickened the left wall outward."
```

The manifest path is relative to the workspace. Each `file` is relative to the manifest. The optional `transform` is a column-major 4×4 matrix in millimeters, applied after converting the units and up axis. Keep part IDs stable across exports. STL defaults to millimeters and Z up. GLB defaults to meters and Y up. 3MF uses the embedded units unless the manifest overrides them.

For larger assemblies, set `group` to a path of names from parent to child. The Parts panel can expand each group and show or hide all its members together. Parts without a group appear at the top level.

### Exporters

- **FreeCAD** supports FCStd and STEP. Set `STLJAM_CAD_INPUT` and `STLJAM_CAD_OUTPUT`, then run `adapters/freecad/export_review.py` inside FreeCAD's Python environment with `MeshPart` available. Use `STLJAM_CAD_OBJECTS` for comma-separated internal object names. The default tessellation deflection is 0.05 mm.
- **Blender** exports self-contained GLB previews. Set `STLJAM_CAD_OUTPUT` and run `blender --background model.blend --python adapters/blender/export_review.py`. Use `STLJAM_CAD_OBJECTS` for comma-separated mesh object names.

## Local storage and geometry

StlJam listens on `127.0.0.1` and stores review metadata in SQLite and model snapshots and captures by content hash. The default data folder is `~/.stljam`. Set `--port` or `--data`, or use `STLJAM_PORT` and `STLJAM_DATA`. Use the same port and data directory for the browser server and the agent. Each exported version is a snapshot, so re-exporting a file under the same name preserves the older review.

Sections and measurements work on the preview mesh. Closed slice contours are filled, with holes preserved. Measurements are straight-line distances on tessellated geometry. Use your CAD tool for exact dimensions and model changes.

## Development

Run `npm test` for model ingestion, review round transitions, version snapshots, MCP over HTTP and stdio, listener state, and the section geometry. See the [architecture notes](docs/architecture.md) and [contribution guide](CONTRIBUTING.md).

StlJam is licensed under the [MIT License](LICENSE). See the [third-party notices](THIRD_PARTY_NOTICES.md) for bundled code.

## Origins and credits

[FrameJam](https://github.com/moritzkremb/framejam), created by [Moritz Kremb](https://github.com/moritzkremb), was the original inspiration for StlJam. Its video review workflow gives a person a preview to annotate and an AI agent a batch of feedback to act on. StlJam adapts that idea to 3D design, where feedback needs to refer to parts, surfaces, dimensions, and the view of a specific model revision.
