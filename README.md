<div align="center">

<img src="desktop/app.png" width="112" alt="Cellfolio logo">

# Cellfolio

**Draw scientific figures from cells, proteins and pathways. Keep every label, connector and illustration editable.**

Start with a blank canvas, open one of nine templates or describe a layout to a connected assistant.
Draw a membrane around a vesicle, trace an image into a reusable vector icon or import a protein from a molecular viewer. Export the finished figure with its artwork credits.

![Version](https://img.shields.io/badge/version-2.5.0-6947dc)
![Platforms](https://img.shields.io/badge/desktop-macOS%20%C2%B7%20Windows%20%C2%B7%20Linux-lightgrey)
![Library](https://img.shields.io/badge/library-6%2C109%20icons-008784)
![Node](https://img.shields.io/badge/Node.js-22.13%2B-438746)
[![MCP](https://img.shields.io/badge/MCP-6%20tools-5144aa)](#connect-an-assistant)

[Quick start](#quick-start) · [Gallery](#gallery) · [Editing](#editing) · [Assistant](#connect-an-assistant) · [Artwork and credits](#artwork-and-credits)

</div>

<p align="center"><img src="docs/images/studio.png" width="1060" alt="Cellfolio editor showing the CAR-T cell recognition template, the icon library and controls for the selected T cell"></p>

## Quick start

With [Node.js](https://nodejs.org/) 22.13 or newer, run the browser editor directly from the repository. The artwork, fonts and editor are included.

```sh
git clone https://github.com/Jetzu/Cellfolio.git
cd Cellfolio
npm start
```

Open [Cellfolio on this computer](http://127.0.0.1:4173). Choose **Templates → CAR-T cell recognition** and click the T cell. The selection bar shows its name, hue, rotation and opacity. Change a label with a double-click, then choose **Export → SVG**. Use **File → Save project file** to keep an editable copy.

For the desktop app, follow the [Mac, Windows and Linux build guide](desktop/README.md). Desktop adds in-app chat, a connection to running molecular viewers and a local project folder. Drawing, searching the built-in library and exporting work offline.

## Gallery

### Manage a collection of figures

The home screen shows the current canvas, earlier drafts and saved copies, including figures created through MCP. Search by name or sort by date. Open the **…** menu on a card or right-click it to rename, duplicate, download, export or move that figure to Trash. A duplicate has its own identity. Restore a discarded figure from **Trash**.

<p align="center"><img src="docs/images/gallery.png" width="960" alt="Project gallery with eight example previews and the per-figure actions menu open"></p>

### Turn an image into a vector icon

Choose **My icons → Image to icon**, or select an uploaded image and choose **Restyle**. The five previews use your image. Choose **Scientific** for a shaded illustration with an outer contour, **Flat color** for simplified fills, **Line art** for outlines or **Silhouette** for a single shape. **Original** keeps the pixels.

<p align="center"><img src="docs/images/restyle.png" width="960" alt="Five style previews of a T cell with a large vector preview, editable swatches and controls for detail and outline"></p>

Start with **Remove edge background** for a plain backdrop. Adjust tolerance until the edges are clean. Choose a palette or sample colors from the image, then click any swatch to change it. Toggle **Original** and **Styled** to check small features before saving. Tracing runs locally and can merge or omit fine details. Check scientific features against the source.

**Save icon** adds the result to **My icons**. Open the **…** menu there to download PNG, download SVG for a traced icon, or **Restyle as new icon** from the original image. The source stays in your local library. A figure contains the placed result.

### Draw a membrane along a path

Press **B** or open **Brushes**. Choose a line, arc, ring or freehand path and drag on the canvas. Start with one of 12 patterns or select a built-in icon and click **Brush**. The [example vesicle](examples/vesicle.cellfolio) opens as an editable figure.

<p align="center"><img src="docs/images/brush.png" width="960" alt="Vesicle with a lipid bilayer ring, draggable anchors and controls for pattern, size, spacing and angle"></p>

Drag a blue point to reshape the path. Click a white dot to add a point or Option-click a blue point to remove it. Switch the pattern, change size, spacing and angle, or flip the repeats to the other side. **Separate into icons** makes each copy independently editable. Older two-handle membrane and helix drawings remain editable under **Shapes**.

### Turn a structure into a protein icon

Open **My icons → Import protein**. Try the PDB code [1UBQ](https://www.rcsb.org/structure/1UBQ) for ubiquitin, or choose a local PDB file. Select a chain, rotate and tilt the structure, and adjust the palette and stroke width. **Save icon** adds it to your personal library and optionally places it on the canvas.

<p align="center"><img src="docs/images/protein.png" width="960" alt="Style protein dialog with a preview of the 76 alpha-carbon positions in ubiquitin, palette, angle, tilt and stroke controls"></p>

**From PyMOL or ChimeraX** in the desktop app, select whole residues in the molecular viewer. In Cellfolio, choose the viewer and copy the generated command. Run it in the viewer's command line. Cellfolio reads the selected coordinates from a temporary local file and opens the styling preview. PyMOL uses the selection named `sele` in state 1. ChimeraX exports the current selection. The viewer's camera and surface rendering do not transfer.

The preview traces Cα positions from the first model, with a limit of 6,500 residues in the selected chains. Gaps longer than 5 Å break the trace. Colors separate chains or segments and shading conveys depth. These are schematic projections. Check the original structure for atomic contacts, ligands and secondary structure. Code lookup requires network access and a four-character entry available in legacy PDB format.

## Editing

### Resize freely or keep the aspect ratio

Choose **Arrange → Resize → Free** to change width and height independently. **Proportional** keeps the ratio when dragging a corner or typing a dimension. The same setting works on a single object, a group or a selection. Cellfolio remembers your choice. Hold Shift to reverse the corner behavior for one drag, or use a side handle to change only one dimension.

<p align="center"><img src="docs/images/resize.png" width="960" alt="The Arrange panel with Free selected and side and corner handles around a T cell"></p>

### Edit text directly on the figure

Press **T**, then click or drag to draw a text box. Double-click an existing label to edit it in place. Select characters to apply bold, italics, underline, subscript or superscript. In the example below, only the plus sign in CD8⁺ is raised. Font, size, color, alignment and line spacing apply to the whole box.

<p align="center"><img src="docs/images/text.png" width="960" alt="In-place editing of CD8 positive CAR-T cell with the plus sign selected and superscript enabled"></p>

Press **Enter** for a new line. Click outside the box or press **Ctrl/⌘ + Enter** to finish. **Escape** cancels the edit. Drag a side handle to wrap text at a different width without changing the font size. An edit counts as one undo step.

### Find an illustration

Each built-in icon has one of 20 subject categories. **Cells** brings 479 entries together across collections. Choose **Simple cells** within that category to see 44 flat illustrations, including helper and cytotoxic T cells, dendritic cells, microglia and epithelial cells. **Cell structures** and **Membranes** contain components. **Proteins** includes receptors, transporters, antibodies and structure drawings. Search still recognizes original source categories. Pin any subject to keep it above the results.

### More controls

| To do this | In the editor |
| --- | --- |
| Select several objects | Hold Option, Alt, Control, Command or Shift while clicking to toggle individual objects. Drag right from empty space to enclose objects or left to include intersecting ones. Shift adds to a box selection and Option or Alt subtracts. |
| Align or distribute | Right-click the selection to align edges or centers relative to the selection or canvas. Use **Arrange** for fixed gaps, exact dimensions, coordinates and angles. |
| Copy, rotate or group | Option-drag or Alt-drag to duplicate. Drag the round rotation handle with Shift for 15° steps. Press Command-G or Ctrl-G to group or ungroup. |
| Connect a pathway | Select two objects and choose **Connect with arrow**. The endpoints follow the objects. Choose an open tip, double arrow or inhibition bar. |
| Find artwork | Search **Icons** by name, synonym or PDB ID. Pin the categories you use most. The initial shortcut list is empty. |
| Crop an icon or image | Choose **Crop**. Use a rectangle, ellipse, rounded frame, hexagon, diamond or custom polygon. Drag the handles or use a square or half-frame preset. **Reset crop** restores the full image. |
| Change the viewing angle | Enter a rotation in **Arrange**. Use **Slant** for a horizontal shear of up to 55° in either direction, or flip either axis. |
| Reuse an image | Open **My icons → Image to icon**. Compare the styles, adjust the palette, then save an icon or place it directly on your canvas. |
| Compare layouts | **Build** previews two to eight steps as a pathway, comparison, grid or cycle. Change an icon by clicking its thumbnail. |
| Prepare a figure | Hide or lock objects in **Layers**. Export SVG or PNG, print to PDF or save an editable `.cellfolio` project. Hidden objects are omitted from exports. |

## Connect an assistant

### In the desktop app

Open **Assistant**, select a signed-in Codex or Claude Code installation, and send a message. The desktop app launches the selected command-line client. One read-only MCP tool, `current_figure`, gives it a description of the selection or visible figure. A receipt indicates when it read that description. Use **Draft figure** to review labels and icons before opening an editable layout.

> *Compare the labels on the selected objects. Which ones could I shorten without losing their meaning?*

> *Draft a three-stage diagram of gene expression with DNA, RNA and protein.*

The connected provider receives your message and recent conversation. The tool can supply the figure title, dimensions and up to 40 objects with labels and positions. Image pixels and raw structure files stay local. Provider usage and data policies apply. Switching figures clears the in-app conversation. Compatible Macs can also use Apple Intelligence, and the desktop app can use downloaded Ollama models.

### From Codex, Claude Code or another MCP client

The separate project server exposes six tools for working with saved figures. To connect the **browser editor's** project folder, run one of these commands from the repository root.

```sh
codex mcp add cellfolio-local -- node "$PWD/scripts/stdio.mjs"
# Or, for Claude Code
claude mcp add --transport stdio cellfolio-local -- node "$PWD/scripts/stdio.mjs"
```

For the **Mac desktop** project folder, use the installed executable instead.

```sh
codex mcp add cellfolio-desktop -- /Applications/Cellfolio.app/Contents/MacOS/Cellfolio --mcp
```

Other stdio clients, including Claude Desktop, can launch `node` with the absolute path to [scripts/stdio.mjs](scripts/stdio.mjs) as the sole argument, or launch the desktop executable with `--mcp`. Restart the client after registering. Keep the local browser editor running to open its project links.

> *Use Cellfolio to search for T cells, B cells, macrophages and dendritic cells. Create a four-cell comparison in teal and give me the editable link.*

| Tool | What it returns |
| --- | --- |
| `search_icons` | Matching IDs, names, artists and licenses |
| `list_templates` | The nine starter figures and their IDs |
| `create_figure` | A new figure built from a template, labeled steps or individual objects |
| `list_figures` | A page of saved figures, newest first, excluding Trash |
| `get_figure` | Editable object IDs and properties, excluding uploaded pixels and structure paths |
| `revise_figure` | A separate revision linked to the original figure |

## Artwork and credits

The 6,109 built-in illustrations come from five collections. Cellfolio includes no BioRender artwork. The [catalog](public/data.js) records source information for imported artwork. The [original drawings](public/art.js) are generated in the editor.

| Collection | Icons | Origin |
| --- | ---: | --- |
| [Reactome](https://reactome.org/icon-lib) | 2,569 | [Individual illustrations](https://github.com/reactome/reactome_illustrations/tree/main/icons) by the credited artists, CSHL, OICR and EBI. [CC BY 4.0](https://reactome.org/license). |
| [Bioicons](https://bioicons.com/) | 2,520 | [Source SVGs](https://github.com/duerrsimon/bioicons/tree/main/static/icons) under the license of each contribution, including CC0, CC BY 3.0 and CC BY 4.0. |
| [Health Icons](https://healthicons.org/) | 727 | Recolored [CC0](https://creativecommons.org/publicdomain/zero/1.0/) illustrations. |
| [Protein Data Bank](https://www.rcsb.org/) | 169 | Cellfolio vector projections of selected chains or complexes from [these PDB entries](desktop/accessions.txt). |
| Cellfolio | 124 | Original scientific drawings, including 44 simple cell designs and eight brush motifs. |

**File → Artwork credits** gives you a list for the current figure. SVG exports include credits in the description. Keep the credits with PNG and PDF exports, identify your modifications and check the license for each illustration before publication. Cite the source structure when using a PDB-derived icon. Imported PNGs and some source SVGs contain raster artwork.

Image tracing uses [ImageTracerJS](https://github.com/jankovicsandras/imagetracerjs) 1.2.6 under the [Unlicense](public/imagetracer.js). The bundled [Inter font](public/inter-license.txt) and [Lucide interface icons](public/lucide-license.txt) have separate licenses. Artwork licenses apply to their respective assets. Cellfolio is an independent project. The named databases, tools and services belong to their respective owners.

## Storage and privacy

Drafts and personal icons stay in the local app or browser profile. **Save copy** creates a snapshot accessible through the matching project server. Placed personal icons travel with the project. Removing an icon from the library leaves existing figures intact. Use a project file for backups, transfers and figures over the 8 MiB project-server limit.

The desktop folder is available under **File → Show Projects Folder**. The browser server binds to loopback and stores snapshots in `.figures/`. To change the browser location or port, set the same absolute `CELLFOLIO_DIR` and `PORT` in the editor and MCP processes. Desktop, browser and private hosted copies have independent storage.

## Render without opening the editor

Each command writes an SVG, an editable project and a credits file. Choose a new output prefix for each run.

```sh
npm run render -- examples/car-t.json output/recognition
npm run render -- examples/immune-cells.json output/immune
npm run render -- output/immune.cellfolio output/second-copy
```

See the [example inputs](examples), [layout definitions](public/layout.js), [SVG renderer](public/render.js) and [project and MCP schema](server/api.mjs).

## Development

```sh
npm ci
npm run check
```

The checks cover the editor geometry, artwork references, structure traces, gallery recovery, project isolation, command-line rendering and an MCP round trip. The build writes the hosted client and Worker to `dist/`. Local development requires no hosting credentials.

See [desktop builds and artwork imports](desktop/README.md) for packaging. For a private hosted deployment, supply your own ignored `.openai/hosting.json` with a project ID, an R2 binding named `BUCKET` and the MCP capability. Run the Worker behind a trusted gateway that replaces client-supplied identity headers. Keep project storage and deployment credentials out of version control.
