# Cellfolio Studio

A scientific figure editor with a shared vector renderer, a local MCP server and a private hosted edition. The application includes its artwork, font and UI icons. The packaged apps include their runtime. Running the editor from source requires Node.js 22.13+ and a recent browser. Cellfolio makes no BioRender or Leo calls.

## New in 2.2

**Home** opens with previews of the current canvas, earlier drafts and saved copies, including local MCP figures. Search by name, sort by date or browse Templates. Click a preview to open it. Use the house in the editor toolbar to return. Open file imports a .cellfolio project from disk. Desktop and hosted projects remain separate.

**Arrange** lets you type positions, dimensions, opacity and angles. Align to the canvas or selection, distribute objects with equal or fixed gaps, move layers, and copy or paste a style. Groups move and align together. Drag right from blank space to enclose objects or left to include intersecting bounds. Hold Shift to extend the selection or Option / Alt to subtract. Drag the round handle to rotate, with Shift for 15° steps. Option / Alt-drag an object to duplicate it. The magnet switches smart guides on and off. Hold Command / Ctrl to bypass snapping temporarily.

**Shapes** includes DNA and lipid bilayer brushes. Drag to draw one and change the curvature in Arrange. Select two objects and choose Connect with arrow to attach its endpoints. Choose a standard, open, double or inhibitory tip. Moving the connector separately detaches it.

**Assistant** in the desktop app can discuss the current selection or figure and propose editable layouts. Choose Draft figure, describe a diagram and select Review draft. Check each label and icon before opening it. Click a thumbnail to change the artwork. Unmatched icons require a choice. The model receives the recent conversation, figure name, object labels and positions, without uploaded image pixels. Chat is kept in memory and cleared when switching documents. The Apple silicon build uses the on-device Apple Intelligence model when available on macOS 26 or newer. The desktop app can also list locally downloaded Ollama models at 127.0.0.1:11434. Chat requires an available model. The editor works offline without AI.

## Install Cellfolio 2.2

- **Mac** — extract the Mac ZIP and drag Cellfolio.app into Applications. Use the package for your processor. The app has an ad hoc signature and lacks Apple notarization. Gatekeeper may block it.
- **Windows x64** — open Cellfolio-Windows-x64.msi. It installs per user and adds Start menu and desktop shortcuts. It has no publisher certificate.
- **Debian or Ubuntu x64** — install Cellfolio-Linux-amd64.deb with your package manager and open Cellfolio from the desktop application menu. Chromium needs sandbox support through user namespaces.

Open **Icons**, choose any category and use the pin button to add or remove a shortcut. No categories are pinned by default. Search by label, PDB ID or a protein synonym. The structure schematics trace alpha carbons for selected chains from the deposited coordinates. They may show fragments or complexes. Colors differentiate chains or segments and shading conveys depth. They are illustrative, not atom-level structures. SVG credit descriptions link to individual entries. Some Bioicons SVGs contain embedded raster images.

The desktop editor uses its own offline project folder. Use **File → Show Projects Folder** to locate it. Browser, desktop and hosted copies use independent storage. Transfer work with editable .cellfolio files. The app accepts the `--mcp` argument for stdio clients. On Mac, after installing the application, run the following in a terminal to register the desktop project store with Codex.

```sh
codex mcp add cellfolio-desktop -- /Applications/Cellfolio.app/Contents/MacOS/Cellfolio --mcp
```

On Linux the executable is `/opt/cellfolio/Cellfolio`. On Windows use the full path to `Cellfolio.exe` in the installed application directory. In all cases pass `--mcp` as a separate argument. Reload Projects to see snapshots saved by an assistant.

## Start the local browser editor from source

Extract the entire Cellfolio folder under Coding, then open a terminal in Cellfolio.

```sh
npm start
```

Open [the local studio](http://127.0.0.1:4173). The server binds to loopback. Keep it running to open local project links. The editor uses HTTP for its compressed icon packs, so opening the HTML file directly will not load the library.

- **Build** opens a live preview. Choose a palette and layout, click a thumbnail to change the icon, change labels, reorder steps and open the resulting editable figure. Choose two to eight objects.
- **Templates** includes a 51-object CAR-T scene and eight other starters. Switching figures keeps the previous working draft in local IndexedDB. Undo history is scoped to the current editing session.
- **Shift-click** selects several objects. Use Ctrl or Command with G to group or ungroup. Groups move and duplicate together. Ungroup for individual resizing and text edits. The selection toolbar aligns edges and centers and distributes spacing.
- **Layers** controls visibility and locks. Hidden objects are excluded from exports. Use the grid button for 20 px movement increments. Select an icon to flip or recolor it, or a connector to set dashes and thickness.
- **File** downloads editable `.cellfolio` files, lists artwork credits and supports printing to PDF. **Export** produces SVG or PNG. PDF quality and paper options depend on the browser print dialog.

## Work with Codex

The hosted Cellfolio plugin and local server are independent. Use the hosted plugin with your private site. To use the local edition, open a second terminal in the extracted project and run this command once with the Codex CLI installed.

```sh
codex mcp add cellfolio-local -- node "$PWD/scripts/stdio.mjs"
```

For PowerShell, run `codex mcp add cellfolio-local -- node (Resolve-Path .\scripts\stdio.mjs).Path`. Start a new Codex session after registration. Clients that support stdio can also launch `node` with the absolute path to `scripts/stdio.mjs` as its sole argument. The stdio server runs independently of the editor.

Try asking your connected assistant to do the following.

> Use Cellfolio to create a four-cell comparison of T cells, B cells, macrophages and dendritic cells in teal. Search for the icons first and return the editable project link.

> Start from the car-t template. Save a separate copy that changes the label “CAR” to “CAR receptor” and return both links.

| MCP tool | Purpose |
| --- | --- |
| `search_icons` | Find icon IDs, names, source licenses and authors. |
| `list_templates` | List the nine built-in templates. |
| `create_figure` | Create from a template ID, labeled steps or custom objects. Return a project link. |
| `list_figures` | Page through saved copies, newest first. |
| `get_figure` | Read editable objects and IDs. Uploaded image bytes are excluded. |
| `revise_figure` | Use changes, add or omit to create another snapshot with a parent ID. The project name and the visible title are independent. |

For a custom figure, pass `name`, `width`, `height` and an `objects` array. Use the top-left corner and dimensions in pixels for x, y, w and h. Text uses its box center, a text string and an fs font size. An icon needs a key from search_icons. A line or arrow runs from top left to bottom right, with rx and ry reversing the respective axes. Fields are defined in server/api.mjs. The editor allows arbitrary manual placement. Review labels, biological interpretation and spacing before publication.

## Render without the UI

Run from the project directory. Each command produces a self-contained SVG, editable .cellfolio file and separate credits text file. Pick an unused output prefix on each run.

```sh
npm run render -- examples/car-t.json output/recognition
npm run render -- examples/immune-cells.json output/immune
npm run render -- output/immune.cellfolio output/second-copy
```

The renderer accepts the same JSON as create_figure, or an exported project. Available layouts are pathway, comparison, grid and cycle. Palettes are violet, teal, ocean and berry. Use short labels for dense cycles. Optional step details are shown in non-cycle layouts.

## Storage and privacy

Browser autosave keeps a working canvas on the current origin. **Save copy** adds a snapshot in Projects that your connected MCP can access. Placed uploads are included in saved copies. An MCP link opens a preview first. No command silently overwrites the active canvas. Snapshots are append-only and limited to 8 MiB each. For large figures, use a downloaded project file.

Local Projects live in `.figures/` beside this README. To change the directory or port, set the same absolute `CELLFOLIO_DIR` and `PORT` in the editor and stdio process environments. Keep this folder private and backed up. The hosted app uses authenticated per-user R2 storage. Transfer work between local and hosted editions via **File** → **Save project file** and **Open project**. They do not synchronize automatically.

## Development

- `npm test` runs the built-in Node tests, including a real stdio server round trip.
- `npm run build` emits the hosted Worker and client assets under dist. `npm run check` runs both.
- public/layout.js owns layout, template definitions and validation. public/render.js draws SVG. studio.js and features.js implement the editor. Files in public/icons contain gzipped JSON maps of SVG artwork.
- server/api.mjs implements the shared project API and MCP contract. The Site entry point trusts identity headers supplied by the private hosting gateway. Use scripts/local.mjs for local development. Do not expose the loopback server to a network.
- Local development and desktop builds work without hosting credentials. To deploy a private Site, supply your own ignored `.openai/hosting.json` with a project ID, an R2 binding named `BUCKET` and the MCP capability. Links use the incoming origin unless `PUBLIC_ORIGIN` is set. Only deploy the Worker behind a trusted gateway that replaces client-supplied identity headers.
- scripts/extend-library.mjs is an optional maintainer utility for a trusted Bioicons static/icons source tree. Back up the catalog and review license metadata before importing.

## Artwork

Includes 72 original Cellfolio illustrations, 169 vector structure schematics based on [Protein Data Bank](https://www.rcsb.org/) coordinates, 2,252 icons from [Bioicons](https://bioicons.com) and 727 recolored CC0 illustrations from [Health Icons](https://healthicons.org/). Each library entry in public/data.js identifies the original author, path and license. Images are distributed under their respective [CC0](https://creativecommons.org/publicdomain/zero/1.0/), [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) or [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) terms. Include appropriate credits with published figures and describe your modifications. SVG exports contain artwork credits in the description. PNG and PDF users can download a credit list from **File** → **Artwork credits**. See public/inter-license.txt and public/lucide-license.txt for the bundled font and UI icons.
