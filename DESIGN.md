---
name: Glyph Studio
description: Proposed desktop visual language for editing terminal animation in Catppuccin Mocha.
colors:
  terminal: "#11111b"
  surround: "#181825"
  panel: "#1e1e2e"
  hover: "#313244"
  track: "#45475a"
  control-edge: "#7f849c"
  ink: "#cdd6f4"
  label: "#bac2de"
  meta: "#a6adc8"
  selection: "#b4befe"
  playhead: "#cba6f7"
  key: "#f9e2af"
  caution: "#fab387"
  destructive: "#f38ba8"
spacing:
  step: "4px"
  related: "8px"
  group: "12px"
  panel: "16px"
  section: "24px"
rounded:
  clip: "2px"
  control: "4px"
  popup: "6px"
---

# Glyph Studio · Desktop design proposal

## Overview

**Make the artwork the brightest sustained detail. Make the current frame the easiest thing to find.** A motion designer refining a four-second terminal intro should be able to follow a single glyph from its cell on the stage to its coordinates and the instant it changes.

[Open the desktop specimen at full size](spec/studio-desktop.svg)

![Proposed desktop frame with the Spark key selected at 1.200 seconds, the source glyph on the left and its transform on the right](spec/studio-desktop.svg)

*Static proposal at 1440 × 900. The startup project is paused during Decode. The left pane shows the candidate Braille artwork. The stage shows the existing fixed-size Spark. The title is deliberately mid-animation. Typeface fallbacks depend on the viewer.*

### What gives the editor its character

The live editor already has a distinctive material to work with. A printed stroke, an empty cell, a Braille dot, a keyframe and a frame boundary all have exact positions. Use the registration marks of a typesetter’s proof to show how those positions correspond.

**The two-corner rule.** Draw a short lavender top-left and bottom-right corner at the bounds of the active subject. Use the same geometry around the cell in the wordmark, on the selected stage object, beside the inspector name and at the ends of its timeline bar. A selected key compresses this idea into a diamond with a contrasting center. The pair always means “this is what you’re editing.” Keep it off hover, keyboard focus and unrelated panels. The wordmark is the only permanent instance.

Borrow Figma’s alignment of property values, After Effects’ relationship between parent tracks and properties, and Resolve’s separation of viewer, transport and time ruler. Glyph Studio’s own geometry comes from **columns, rows and frames**. Keep the existing docks, native controls, Mocha palette and working model.

### What changes in the composition

| In the live desktop editor | Proposed treatment |
|---|---|
| Two horizontal rows of outlined commands, three outlined panel toggles and a filled download button | One matte command strip. Group by task, indicate open docks with filled regions inside their icons, reserve the strongest fill for Play. |
| A dashed perimeter surrounding the terminal and another outline around the artwork | A precise change of surface at the terminal edge, sparse measuring ticks outside it and two registration corners on the subject. |
| Spark’s name, key time and “Edit keyframe” stacked above full-width fields | One identity line, one section label and aligned value columns. A key diamond and its exact time stay adjacent. |
| Repeated rounded labels, rails and bordered effect bars | Continuous lanes. Parent rows use tone, child rows use indentation, effects use a narrow colored edge. |

## Colors

Keep the existing Mocha primitives. The frontmatter assigns their proposed roles. Use the product's actual artwork colors in every preview, including imported values outside Mocha. The green Spark in the specimen belongs to the project.

| Material | Use |
|---|---|
| Crust · terminal | Exact output rectangle, glyph proof and isolated preset preview. Leave every empty cell clear. |
| Mantle · surround | Space beyond the output, command strip, field interiors and property lanes. |
| Base · panel | Dock faces, parent rows and transport. One continuous plane per region. |
| Surface 0 and Surface 1 | Hover or active parent row, then duration bars and pressed controls. Reserve Overlay 0 for edges that need more definition, ruler ticks and disabled marks. |
| Text, Subtext 1, Subtext 0 | Editable values and subject names, then labels, then units and explanatory text. Keep essential numbers at full opacity. |
| Lavender · subject | Registration marks, active layer name and enabled panel symbols. |
| Mauve · time | Play, current time, playhead and the selected key. Glitch retains its existing mauve as a narrow strip. Shape and location distinguish it from time. |
| Yellow, Peach, Red | Ordinary key diamonds, warnings with a triangle, errors with a message and destructive actions with a verb. Red is the proposed Mocha extension. |

Keep the existing effect families consistent from library to timeline. Particle and Orbital assembly use Green `#a6e3a1`, Gravity drop Teal `#94e2d5`, Wave Blue `#89b4fa`, Glitch Mauve, Reveal and Decode Peach, fades Pink `#f5c2e7`. Pair a solid 3 px leading strip with 16% of the same hue over Mantle. Set clip names in Text. Reserve a full outline for selection or focus.

## Typography

Use **IBM Plex Sans** for the interface and **IBM Plex Mono** for measurements. The narrow open letters keep property names readable beside dense numbers. The shared family makes the clock and the inspector feel related. Prefer local assets if adopted. Use Arial or the platform sans and a system monospace as fallbacks. The specimen requests Plex with fallbacks. It embeds no fonts.

| Role | Size / line height | Weight and setting |
|---|---|---|
| Studio name and selected subject | 15 / 20 px | 600, natural case, no expanded tracking |
| Panel title and current time | 14 / 20 px | 600 sans for titles, 500 mono for time |
| Commands, parameters and layer names | 13 / 18 px | 400–500, 600 for the active layer |
| Values, units, clip names and help | 12 / 16 px | 500 mono for values, 400 sans for prose |
| Ruler graduations | 11 / 16 px | 500 mono, reserved for the scale |

Use tabular figures and a fixed advance for the sign and decimal point. Align numeric entries to the right, choices to the left. Display seconds to three decimals in the transport and key editor, two on major ruler ticks. Preserve stored precision when editing. Keep units outside editable strings.

**Protect the renderer.** Terminal artwork keeps its current fixed-cell measurement, line height, whitespace, disabled ligatures and fallback handling. The UI font choice never changes glyph layout, the selected text asset’s font or exported data.

## Layout

Use the specimen as a proportion study. All measurements are CSS pixels at 100% desktop scale. They describe a starting composition. User-resized panes, collapsed panes, canvas-only mode, manual zoom and the existing mobile panel switcher remain available.

- A 48 px command strip spans the top. Below it, all three panel titles share a 40 px band and one baseline.
- At the illustrated size, Assets takes 248 px, Inspector 288 px and the viewer the remaining 904 px. The layer-name column starts at the same width as Assets. Keep its own labels readable when Assets collapses.
- A 52 px transport sits directly under the viewer. The timeline occupies the lower 320 px in the specimen. Its header, ruler and tracks are distinct horizontal bands.
- Use the 4 px rhythm from the tokens. Pair a value and unit closely, leave 8 px between related controls and 16 px at dock edges. Use the largest interval between unrelated groups. Allow optical corrections of 1–2 px for strokes and symbols.
- Keep shared dividers visually 1 px wide. Preserve the existing wider drag area and keyboard resizing. A hovered divider changes to Lavender along its active length. Nothing shifts.

## Elevation & Depth

Docks meet edge to edge. Use a single shared seam, with no inset cards or shadows on tools. A field sits one tone below its panel. A menu sits one tone above it with a fine Surface 1 perimeter. Only floating menus, the welcome dialog and tour need a short shadow. Use the existing Crust scrim for modal focus.

The viewer’s broad Mantle surround gives the darker terminal a crisp silhouette. Keep measuring ticks, selection guides, controls and status text on separate editor layers. None may enter a rendered cell, a saved project or an export.

## Shapes

Square panels and terminal corners establish the grid. Give individual fields a small radius and use nearly square ends for duration bars. No nested frames, pills for routine status, gradients, glass, glow or decorative grid across art.

Draw interface symbols as a single SVG family on a 16 × 16 grid. Use 1.5 px strokes, round joins, consistent optical weight and a 2 px inset. Use filled geometry for playback and keys. Move the play triangle 1 px right for optical balance. Keep icon artwork separate from the user’s glyph catalog.

| Command family | Drawing convention |
|---|---|
| Undo / redo, open / save, download | Mirrored bent arrows, folder and disk, arrow into tray. Keep text for file and export actions. |
| Assets / Inspector / Timeline / Canvas only | The same view rectangle with a left, right, bottom or empty interior. Add a tonal pressed surface on activation. |
| Reset / Play / Pause / Loop | Triangle against a start bar, solid triangle, two equal bars, paired return arrows. Loop retains its label and pressed state. |
| Expand / reorder / remove | Chevron for disclosure, straight vertical arrows for stacking, bin beside an explicit delete verb. |

Use accessible names on icon-only commands. Show the label and any existing shortcut on hover or keyboard focus. Avoid font-dependent arrow characters and emoji in chrome.

## Components

### Command strip and transport

Keep the wordmark and save state together. Follow with history, project files and workspace toggles. Align export settings and Help to the right. Divide groups with short vertical rules. Use quiet 28–32 px controls with transparent resting surfaces. Keep Script and .glyph as separate direct downloads, show terminal alignment beside them and retain the conditional local export action.

The status slot uses muted text at rest. A small Peach dot accompanies “Unsaved changes.” The same dot in Green accompanies “Unchanged” and “Loaded.” Keep “Download requested” without a dot, distinct from confirmation of disk persistence. Use the existing live message area for operation detail, recovery instructions and effect-placement notices. Let long messages wrap outside the artwork. Reserve one line under the transport on desktop so a message never resizes the canvas.

In the transport, place Reset, Play/Pause and Loop together. Play owns the only large Mauve fill, with a Crust symbol. Give the seek bar a 3 px track, Lavender elapsed portion and a short rectangular thumb. Right-align the current time and quieter duration in a reserved width. Pause changes the symbol in place. A running clock must never move its neighbors.

### Terminal and selection

Keep Fit and every manual zoom choice in the viewer heading. Center the terminal on whole physical pixels wherever the measured cell grid permits. For the 100 × 16 example, show small reference ticks outside the top and left edges at quarter intervals. Omit subdivisions when they compete with artwork.

Use an understated 1 px bounding line and two 8 px arms with 2 px strokes on opposite corners. For resizable artwork, show all four existing handles as contrasting solid squares above the line. Fixed-size art retains the open corners alone. For clipped content, change the boundary to Peach and retain the warning text. Leave the candidate asset preview unmarked.

### Inspector

Keep the subject name in the same position as selection changes. On the right, show the selected property type or key time. Use sentence case for section titles. Place labels on the left and begin fields on a common vertical axis 92 px from the inner edge. A 28 px inset field sits within a 36–40 px row. Numeric fields keep native keyboard editing and stepping.

| Selection | Visible composition |
|---|---|
| None | A single quiet line about selecting an object. Keep Project settings accessible below it. |
| Object | Name, transform, Set keyframe, visibility range, then an Artwork disclosure with the fixed-cell proof and raw glyph editor. Delete object comes last. Preserve the fixed-size hint where applicable. |
| Keyframe | Object name, diamond and exact time. Show transform values, editable Time and Delete keyframe. The specimen shows Spark at 1.200 s. |
| Effect | Object name and effect family mark, then effect type, Start, End, Strength and Remove effect. Keep precise time inputs alongside the visual timeline. |

**Position.** Pair X and Y in equal fields, each with a muted axis prefix. Preserve the center origin and expose “Center = 0” as field help. Keep signs and digit columns clear.

**Opacity and color.** Display opacity as a decimal from 0 to 1 with the existing step. The color row sits below the asset proof, for icons, text and imports alike. It edits the selected object or key and names it. With no selection it sets the color of the next object. The proof always uses the color shown. Pair a 16 px color swatch with a readout of the project hex value. The whole row activates the native picker. Keep the swatch visible on dark colors with a fine neutral keyline.

**Time and easing.** Use the same inset surface for the easing selector. Keep native options. A static object reads “Object transform.” An animated object shows a solid diamond and “Keyed” at an existing key or a hollow diamond and “Interpolated · edits add key” between keys. Include the snapped time. A selected key retains its own timestamp even when the playhead moves. These indicators describe current edit behavior. Only the explicit Set keyframe command looks actionable.

Separate destructive actions with extra space and a bin icon. Place the existing Project settings disclosure beneath a horizontal seam. Pair Columns with Rows and Seconds with FPS. Show the allowed range beside each label, taken from `PROJECT_LIMITS`. Keep the selection heading stable when settings open.

### Assets, effects and presets

Treat the source pane as a glyph specimen sheet. Use an Icon / Text switch, a named source chooser, then one large Crust proof area. Center on the true cell block, preserving spaces and Braille alignment. Show measured columns × rows in the lower margin. Use a quiet metadata line outside the art if the proof fills the space.

- Icon mode keeps the glyph list. Text mode retains the text input, font, weight and live type sample. Distinguish the proportional type sample from the rasterized terminal proof.
- Keep Classic ASCII, Braille HD, Half-block and Raster ASCII available. Use a common slider style and a fixed right column for resolution and stroke. Make unavailable parameters visibly inactive.
- Keep Add artwork and Replace art side by side. Disable Replace art without a selection so the panel does not shift. Offer plain text inside Text mode. Preserve the selected object while preparing alternate art.
- Show effects as continuous rows with a family strip, name and trailing plus. Hover highlights the row. Preserve click-to-add, drag-to-track and the placement hint. Keep drag available when no click target is selected.
- Use one disclosure for motion presets. Preserve sequence, duration, strength, independent preview progress, sample and Apply at playhead. Keep its preview visually smaller than the source proof.

### Timeline and keyframes

Give time the clearest vertical line on the screen. A 2 px Mauve playhead descends from a small flat-topped pointer. Break the line behind a selected diamond with a Crust clearance so the center remains visible. The top strip carries Timeline, zoom, full hovered or focused name and time. Keep the ruler and layer labels pinned while scrolling.

- **Ruler.** Major ticks align with frame-aware labels and faint vertical guides. Shorter minor ticks sit within the ruler. Keep endpoint labels inside the rail and clear of the pointer. Preserve 1×, 2×, 4× and 8× zoom and frame stepping.
- **Layers.** Use 30 px lanes and 20 px bars. Parent rows carry disclosure, layer name and reorder controls. Indent Transform and effect names by one icon column. Keep the full label available on focus and hover. Carry the selected parent’s corners into its duration bar.
- **Clips.** Use the family edge and tint from Colors. At narrow widths, drop inline text first and retain the label in the pinned column. Show both trim edges on hover or focus. Keep the existing wider interaction zones and drag-time feedback. A selected clip gets a Lavender perimeter without losing its family strip.
- **Keys.** Use a 10 px Yellow diamond at rest. A selected key is 12 px with a dark center and clearance. Draw a separate focus indication outside the diamond. Keep each key’s center on its true timestamp, including at the first and last frame. Preserve drag snapping and selection through redraws.

### Interaction states

| State | Visual response |
|---|---|
| Rest / hover / press | Bare command, Surface 0 hover, Surface 1 press. Preserve dimensions and alignment. |
| Selected / focused | Selection persists across panes. Keyboard focus adds an independent 2 px Lavender outline with a 2 px dark gap. Inset the ring where a scroll edge could clip it. |
| Disabled / busy | Muted symbol and text, no hover response. While generating art, reserve proof height and show a small progress label. |
| Empty / invalid | Keep headings and field positions. Identify the affected field with a short message and an icon. Preserve the last valid value on rejected edits. |
| Drag / trim | Show the active edge or object, exact time or position where available and a clear destination. Restore the resting state on cancellation. |
| Welcome / tour | Reuse the same type scale, a single filled next action and quiet Back and Skip controls. Outline each target with a 2 px Mauve ring drawn above the editor, with a slow outer pulse that is static under reduced motion. Never cover a target with the tour panel. |

Selection, typing, key changes, scrubbing, playback and resizing update immediately. Allow 100 ms for hover color and 140 ms for a menu or tooltip to fade in. Honor reduced motion. Keep native semantics, existing names, keyboard shortcuts, focus restoration, touch targets and unsaved-work safeguards. The visual marks do not shrink interaction areas.

## Do's and Don'ts

- **Compare the same frame.** At 1.200 s, Spark should read as one subject across the output, inspector and timeline. Move the playhead away from the selected key. The inspector must still identify the key being edited.
- **Judge the composition at a glance.** The glyph should lead, then the playhead and selected property. If export, borders or effect fills dominate, reduce their area or contrast.
- **Test the quiet states.** Compare an empty selection, a long layer name, overlapping keys, a narrow clip, a black swatch and a warning beside active playback. Keep meaning legible without relying on hue alone.
- **Preserve the output.** Compare the same project before and after a future implementation. Artwork cells, timing, undo history, project files and exported content must retain their behavior. The proposed artwork guides belong exclusively to the editor.
