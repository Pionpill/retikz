---
name: retikz-core
description: Draw a Kernel JSON scene with nodes, coordinates, paths and scopes, without a framework or diagram provider.
---

Use the installed CLI from the project directory: `pnpm exec retikz`, or the project's own `./node_modules/.bin/retikz` (PowerShell: `.\node_modules\.bin\retikz.cmd`). These run the same CLI. Once that binary works, it needs no global package manager or Corepack download.

## Build a scene

Use a fixed `viewBox` for a requested frame. Coordinates increase right and down; node positions are centers. Use the [JavaScript generator](scripts/generate-anchored-connection.js) to build ordinary JSON IR without importing Retikz, or start directly from the [JSON scene](examples/anchored-connection.json). To run the generator from your project directory and write `scene.json` there:

```sh
node node_modules/@retikz/core/skills/retikz-core/scripts/generate-anchored-connection.js
```

Change the frame, positions and routing to match the drawing. For free geometry, a step's `to` can be an `[x, y]` pair instead of an anchor. A path needs at least two steps. Use `{type:'step', kind:'curve', control, to}` for a quadratic or `kind:'cubic'` with `control1`, `control2`, and `to`; controls are not waypoints. Close a filled outline with `{type:'step', kind:'cycle'}`. Label fonts and text colors belong on the label itself; arrowhead dimensions scale with stroke width.

For repeated elements, design the saved IR around the shared fields before generating the children:

- Put the family inside a `scope` with `defaults.node` (style, layout, shape) or `defaults.path` (style, settings for existing labels and arrows). Keep connected nodes, waypoints and routes in the same reference context and preserve paint order.
- Emit only the varying properties on each child. Spreading a common style into every child in a JS loop makes the script shorter, not the JSON. Inspect the serialized scene for repeated font, layout or stroke objects.
- Keep distinct shapes and annotations. For repeated, independent strokes with the same paint, use subpaths starting with `move` in one path when they need no separate arrows, labels or targets.

## Choosing fields

| Need                     | Author fields                                                                                                                                                       |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Text at a point          | A node with `position`, `text`, `style.textColor` and `style.font` (`family`, `size`, `weight`, `style`).                                                           |
| Box around text          | The default node shape is a rectangle. Set `layout.minimumSize`, `layout.padding`, top-level `cornerRadius`, and `style.fill` / `stroke` / `strokeWidth` as needed. |
| Lines, contours, symbols | Build path steps from the drawing coordinates. Set `style.stroke`, `strokeWidth`, `fill` or `dashPattern` on the path, not on individual steps.                     |

## Look up only what's missing

The [plain JSON connector](examples/anchored-connection.json), [filled path](examples/path-steps.json), and [grouped route through a named coordinate](examples/showcase.json) are alternatives for different needs, not a sequence of setup steps. A `scope` moves its children together; a `coordinate` names an invisible waypoint. Domain composites require a registered provider.

Start from the example when it already covers the geometry. If validation or the design requires an unfamiliar field, query that specific field. For example, to get the keys of a font object rather than printing an entire node schema in PowerShell:

```powershell
$cli = '.\node_modules\.bin\retikz.cmd'
$font = (& $cli schema core node --path style.font | Out-String | ConvertFrom-Json).schema
$font.properties.PSObject.Properties.Name
```

Use the [manifest](manifest.json) for unknown component names. Keep values from a query for related lookups; recursively expanding a whole scene also expands variants irrelevant to the drawing.

## Deliver from one source

After writing the scene, validate and render the requested formats. For example, in PowerShell:

```powershell
$cli = '.\node_modules\.bin\retikz.cmd'
& $cli validate scene.json --json
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
& $cli render scene.json -o result.svg --json
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
& $cli render scene.json -o result.png --json
```

The commands and their stdout are the execution record. Report the actual paths and diagnostics from those receipts; inspect the rendered files for visual or task-specific requirements that validation cannot establish.
