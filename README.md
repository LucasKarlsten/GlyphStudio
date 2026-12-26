# Glyph Studio

**Create motion, not frames.**

An animation-first editor for short terminal animations. Import ASCII art, animate layers with keyframes and procedural effects, and export standalone Bash playback.

## Run locally

Requires Node.js 20+ for the local server and tests. No runtime npm dependencies or build step required for local development. The development dependencies are Wrangler, for deployment, Playwright, for browser tests, and sharp, which Wrangler already installs, for icons. The home screen icons are rendered from `favicon.svg`. Run `npm run icons` after changing it, and commit the PNG files.

```sh
npm run dev
```

Open http://127.0.0.1:5173. For regression tests, run `npm test` (Bash required).

### Browser tests

`npm run test:browser` builds Studio, serves it on port 4173, runs `tests/*.browser.mjs` in Chromium and WebKit, and stops the server. CI runs the same command, one job per browser.

- Install the browsers once, and again after a Playwright update: `npx playwright install --with-deps chromium webkit`.
- One browser or test: `npm run test:browser -- --project chromium -g workspace`.
- Step through a test: add `--ui` or `--debug`.
- After a failure, run `npx playwright show-report coverage/browser-report`. The report has the failed assertion, a screenshot, the console and a trace. In CI, download the `browser-report-*` artifact, which is kept for 7 days.

New tests import `test` from `tests/studio.mjs`, which opens the editor with empty storage and fails on uncaught errors.

## Static production build

Run `npm run build` to generate an allowlisted `dist/` directory, then `npm run preview` and open http://127.0.0.1:4173. The static preview has no local export API. The browser only enables local export on the loopback development origin (port 5173) after a successful capability check. Normal downloads and project save/load work in both modes. Never deploy the repository root; publish only `dist/`. For Cloudflare hosting, see [DEPLOYMENT.md](DEPLOYMENT.md).

## First visit and startup project

The welcome screen offers a six-step tour: add artwork, move it, add an effect, play it, download it and choose what to do next. A pulsing outline shows where to click, and each step responds when you try it. Every step can also be skipped with **Next**. Use **Help** to reopen the tour.

The tour never edits the project by itself. The last step can open an empty canvas or one of two templates. Studio asks before it replaces unsaved changes, and Undo brings the previous project back.

To change the default project, make an animation in Studio, choose **Save project**, and replace `src/examples/startup-project.json` with that file. Run `npm test` before committing. Studio opens the four-layer Glyph Studio wordmark paused on its final frame. Press **Play** to watch the full animation. The editor falls back to the built-in demo if the JSON is missing or invalid.

## Icon library

Choose from 16 original, editable ASCII glyphs. **Color** below the preview sets the color of the next object, or edits the selected object or keyframe. The preview shows the color the artwork will have. Replace art on the selected layer to keep its motion, or add a new animated layer. The default demo uses Spark; all icons use a 16-column by 9-row grid and work with the existing printable-ASCII Bash exporter.

## Import PNG or SVG

Choose **Assets → Import** or drop one file onto Assets. Studio decodes the image locally. The saved project contains the converted glyphs and layer name. Keep the original file if you want to rasterize it again.

- Use a still PNG (up to 5 MiB) or a static SVG (up to 512 KiB, 3,000 elements) with a viewBox or pixel dimensions. Images are limited to 4,096 pixels per side and 8 megapixels. SVG supports paths, basic shapes, groups, transforms and plain presentation attributes. Convert text to paths. For stylesheets, gradients, embedded images or linked resources, export a PNG first.
- Choose Braille HD, Half-block or Raster ASCII. Resolution sets the width in terminal columns. Studio accounts for the taller shape of terminal cells. Lower the threshold to keep faint edges. For a light logo, enable **Invert light and dark**. Transparent pixels remain empty.
- Choose **Add artwork** for a new object or **Replace art** to keep the selected layer’s animation. Changes support undo and redo.

## Timeline (v0.3 development)

Objects own their artwork, visibility interval, transform keyframes and independent effect clips. Click an effect to add it at the playhead, or drag it onto an object track. Drag a clip to move it; drag its left/right edge to trim. Select a clip for its inspector or expand/collapse an object. Undo/redo stores up to 100 project snapshots. Save/export uses the same deterministic engine as preview.

Character effects are evaluated in stored order, with independent start/end/strength. Normal effects settle at their end; fade-in and fade-out affect visibility before/after their clips respectively. Object visibility is independent of effect timing. Up to 64 effects per object. Existing valid v0.2 projects are migrated on load; old effect windows become clips, and old objects remain visible from their original start until project end. The saved v3 format is not readable by v0.2.

Object bars can be trimmed at either edge to change visibility without deleting effects or keyframes. Drag the middle to move the object together with its effects and keys, within project bounds.

Drag the green playhead handle or scrub the time ruler to seek through frames. Left/Right steps by one rendered frame at project FPS, including the final partial frame. Scrubbing pauses playback without editing the project.

### Animation presets

Expand **Animation presets** in Assets to preview Orbital intro, Glitch reveal, or Fade outro independently of the project. Set duration and strength and click **Apply at playhead** with an object selected. The sequence must fit in the object's visible interval. A preset appends ordinary editable clips, and one Undo removes the whole sequence. Preset definitions in `src/engine/presets.mjs` use normalized `[effect, start, end, strengthMultiplier]` tuples.

## High-resolution glyphs (v0.4 experiment)

The asset library includes 16 original vector shapes rendered as Braille, half-blocks or raster ASCII at 8–32 columns, with adjustable stroke thickness. Classic ASCII assets remain available. Preview zoom changes display size only. Generated art is stored as text, so existing timeline editing and save/load work without a schema migration. Bash export accepts printable ASCII plus Braille and the three half-block characters; Unicode playback requires a UTF-8 locale and a compatible single-cell terminal font.

### Dot assembly

Select Braille artwork, reset the playhead and click **Dot assembly** in Effects. Press Play to watch individual dots settle into the artwork. Adjust Strength for the spread and drag the clip ends for timing. Particle assembly still moves entire cells.

Dot assembly runs after character effects. Each Braille cell contains two columns and four rows of dots. Scattered dots share a cell within a layer and clip at the canvas edge. Other characters keep their cells. Overlapping dot clips use the larger current spread. Studio, Bash and .glyph use the same deterministic frames. Older Studio versions cannot open projects containing the new clip type.

## Local export

Run npm run dev inside WSL from a repository stored on the Linux filesystem. Export locally generates the script on the server in the ignored exports/ directory, with unique filenames (banner.sh, banner-1.sh, etc.). Download script still uses normal browser downloads. The local server binds only to 127.0.0.1:5173, accepts same-origin JSON project data, and generates scripts itself; it never executes exports. Run bash exports/banner.sh to preview. Static hosting does not support local export.

## Data-only playback export

**Download .glyph** creates a versioned, pre-rendered JSON animation. It is not executable or editable; use **Save project** for editing or **Download script** for Bash playback. See the [version 1 specification](spec/README.md). A native player is not included yet.

## Terminal playback

Choose Left, Center or Right in the export toolbar. The generated script calculates the padding from the terminal width at runtime. Run `bash banner.sh` or `zsh banner.sh` (Zsh invocation delegates to Bash before accessing arrays). Override the alignment at runtime with `bash banner.sh center`, `left` or `right`. Bash remains required. Alignment is horizontal and applies to the whole project canvas; playback leaves the final frame in the terminal. Terminal resize during playback is not supported.

## Canvas and coordinates

Columns and rows define the exported character grid. Drag visible artwork directly in the terminal preview; the selected object is outlined, and its base position snaps to whole cells. Static objects move their sole keyframe; animated objects receive a position keyframe at the playhead. Inspector X/Y are relative to the center of the visible artwork: positive X is right, positive Y is down. Canvas resizing preserves relative coordinates, with half-cell ties rounded toward the upper left. Existing JSON stores absolute positions for compatibility. Oversized or out-of-bounds objects produce warnings; effects may travel beyond the canvas and are clipped by the renderer. Preview dragging clamps the base artwork where possible. Undo/redo includes object movement.

## Keyboard shortcuts

- Left / Right: previous / next frame (outside form fields).
- Ctrl/Cmd+C / Ctrl/Cmd+V: copy and paste the selected object, effect or keyframe at the playhead. Effects and keyframes paste onto the selected object. The internal clipboard is local to the editor session; text fields retain native copy/paste. Objects preserve their entire animation and receive new IDs. Pasted clips shift earlier if needed to fit the project.
- Delete / Backspace: remove selected object, effect clip or keyframe. The final object and final keyframe of each object are protected.
- Ctrl/Cmd+Z: undo; Ctrl/Cmd+Shift+Z: redo.
- Ctrl/Cmd+S: save project, including the field being edited.

**Help** lists the same shortcuts. In Inspector fields, Enter commits the value and returns the keyboard to playback. Tab and the arrow keys keep editing.

Shortcuts do not intercept typing in form fields. On desktop, the timeline stays anchored and panels scroll independently.

## Architecture

- `src/engine/`: pure character-grid rendering and project validation.
- `src/editor/`: browser UI and playback controls.
- `src/exporters/`: standalone Bash generation.
- `src/examples/`: sample project.
- `tests/`: deterministic engine and export checks.

The preview and exporter use the same renderer. The editor uses native JavaScript modules for now, avoiding a framework migration while the engine is being established. A TypeScript or React migration can be evaluated when the UI and project model stabilize.

## Status

Early development. Export supports printable ASCII and a limited Unicode glyph set; actual terminal playback, browser integration, and resize behavior need further validation. No formal release or license selected yet.
