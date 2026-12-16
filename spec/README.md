# .glyph playback format, version 1

A `.glyph` file is a UTF-8 JSON object with pre-rendered terminal frames. It is not an editable Studio project, an executable script or a terminal escape stream.

| Field | Meaning |
| --- | --- |
| `format`, `version` | Always `"glyph"` and integer `1`. Reject unsupported versions. |
| `width`, `height` | Canvas columns (10–100) and rows (3–35). |
| `fps`, `durationUs` | Nominal frames per second (5–30) and duration in microseconds (200,000–10,000,000). |
| `frames` | Exactly `ceil(durationUs × fps / 1000000) + 1` frames in playback order. |
| Frame `atUs` | Presentation time: `min(durationUs, round(index × 1000000 / fps))`, starting at index 0. Play relative to a monotonic start time, not one fixed sleep after another. The last sample is at the exact end, including for a partial frame interval. |
| Frame `rows` | Exactly `height` rows, top to bottom. |
| Row `text` | Exactly `width` single-cell glyphs, left to right. Trailing spaces are significant. |
| Row `colors` | Left-to-right foreground runs `[count, color]`, totaling exactly `width` cells. A color is lowercase `#rrggbb` or `null` for terminal default. There is no background color or style. |

Supported glyphs: printable ASCII U+0020–U+007E, Braille U+2800–U+28FF, and U+2580/U+2584/U+2588 blocks. No newlines in rows, combining marks, emoji, control characters, ANSI escape codes or markup. This assumes a monospace UTF-8 terminal that renders the supported glyphs as one cell.

A reader should limit the file to 24 MiB **before decoding/parsing**, reject unknown fields in version 1 and validate the whole file before drawing it. Treat glyphs as literal data. Terminal escape sequences, placement, speed, loops and cursor handling belong to the playback application, not the file. The final frame remains displayed if the player leaves output in the terminal.

The [schema](glyph-v1.schema.json) checks structure and ranges. Readers must additionally enforce the byte size, exact dimensions, sum of color runs, frame count and exact timestamps. See [the golden fixture](fixtures/hello.glyph) for reference. Studio uses the same renderer as the preview and Bash exporter, with explicit presentation times for the data-only export.
