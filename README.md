# Glyph Studio

**Create motion, not frames.**

An animation-first editor for short terminal animations. Import ASCII art, animate layers with keyframes and procedural effects, and export standalone Bash playback.

## Run locally

Requires Python 3 for the local web server and Node.js 20+ for tests. No npm dependencies or build step.

```sh
npm run dev
```

Open http://127.0.0.1:5173. For regression tests, run `npm test` (Bash required).

## Icon library

Choose from 16 original, editable ASCII glyphs. Replace art on the selected layer to keep its motion, or add a new animated layer. The default demo uses Spark; all icons use a 16-column by 9-row grid and work with the existing printable-ASCII Bash exporter.

## Motion controls

Each layer can combine two effects (including orbital assembly, glitch and gravity drop), with independent strength sliders and a shared start/end window. Old single-effect projects with valid timing remain supported. Drag timeline diamonds to move keyframes, snapped to the project FPS; collisions are rejected rather than overwriting another key. Color now interpolates between keyframes. Preview and Bash export share the same deterministic renderer.

## Architecture

- `src/engine/`: pure character-grid rendering and project validation.
- `src/editor/`: browser UI and playback controls.
- `src/exporters/`: standalone Bash generation.
- `src/examples/`: sample project.
- `tests/`: deterministic engine and export checks.

The preview and exporter use the same renderer. The editor uses native JavaScript modules for now, avoiding a framework migration while the engine is being established. A TypeScript or React migration can be evaluated when the UI and project model stabilize.

## Status

Early development. Export supports printable ASCII only; actual terminal playback, browser integration, and resize behavior need further validation. No formal release or license selected yet.
