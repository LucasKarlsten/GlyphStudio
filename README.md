# Glyph Studio

**Motion graphics for your terminal.**

Glyph Studio is an animation-first editor for short ASCII terminal animations: CLI startup banners, logos, and playful command-line experiences. The goal is to create motion with layers, keyframes and procedural effects rather than draw every frame manually.

## Try the prototype

Clone this repository and open `index.html` in a modern browser. No build step or installation is required.

1. Play the included demo or paste ASCII art into a layer.
2. Edit layer effects, position, color and opacity keyframes.
3. Scrub the timeline to preview the animation.
4. Save the editable project as JSON or export `banner.sh`.
5. Inspect the exported script, then run `bash banner.sh` in an interactive terminal.

The Bash exporter uses ANSI terminal colors, Bash, tput and sleep. It skips non-interactive terminals, CI and terminals that are too small. Export currently supports printable ASCII only.

## Direction

- Animation-first workflow: layers, keyframes, easing and procedural effects.
- Deterministic character-grid rendering for preview and export.
- Portable, standalone terminal playback without requiring the editor.
- A small, testable engine separated from the user interface over time.

## Status

Early v0.1 prototype. The initial single-file editor is intentionally simple. Browser compatibility, real-terminal rendering, export robustness and automated tests need further validation. No formal release or license has been selected yet.
