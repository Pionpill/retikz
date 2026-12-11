---
name: retikz-core
description: Draw a Kernel JSON scene with nodes, coordinates, paths and scopes, without a framework or diagram provider.
---

Start with the [anchored connection](examples/anchored-connection.json): both nodes inherit their layout and typeface; B only sets its different fill. For repeated elements, design the saved IR around the shared fields before generating the children:

- Put the family inside a `scope` with `defaults.node` (style, layout, shape) or `defaults.path` (style, settings for existing labels and arrows). Keep connected nodes, waypoints and routes in the same reference context and preserve paint order.
- Emit only the varying properties on each child. Spreading a common style into every child in a JS loop makes the script shorter, not the JSON. Inspect the serialized scene for repeated font, layout or stroke objects.
- Keep distinct shapes and annotations. For repeated, independent strokes with the same paint, use subpaths starting with `move` in one path when they need no separate arrows, labels or targets.

Scale the frame and layout in scene units; PNG at DPR 1 gives the frame's pixel dimensions. Built-in arrowhead length and width scale with the host path's stroke width: increasing the stroke already enlarges the head. For ordinary connectors leave the head dimensions unset initially. A label has its own `font` and `textColor`, not a node `style` object.

To draw a filled outline, see the [path steps example](examples/path-steps.json). Each entry in the path's `children` is a step; provide at least two. Read the example in drawing order:

1. `move` places the cursor at `[20, 76]` without drawing. `line` draws straight up to `[20, 50]`.
2. `curve` bends toward one control point and ends at `[80, 32]` (quadratic Bézier). `cubic` continues from there to `[140, 76]`: `control1` sets the direction leaving the start and `control2` sets the direction approaching the end. The controls shape the curves; they are not waypoints.
3. `cycle` draws the closing edge back to the last `move`, forming the bottom of the outline. Omit it for an open route.

For grouped or anchored routes see the [request and response example](examples/showcase.json). It uses all four built-in Kernel scene child types:

| Element      | How the example uses it                                                                                                                                                                                                                       |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `scope`      | Groups the exchange in one local coordinate system. Change the scope position to move nodes, waypoints and routes together.                                                                                                                   |
| `node`       | Gives each participant a stable ID, visible text, a position and a styled frame. Coordinates locate its center; x increases rightward, y downward.                                                                                            |
| `coordinate` | Names a point on the return lane without drawing a box or a label. Reuse its ID wherever a step needs this waypoint.                                                                                                                          |
| `path`       | Joins facing node anchors with move and line steps for the outward requests. The return combines two curves with straight segments through the waypoint. Its dash pattern, end arrow and path label describe the return without another node. |

Keep the scene envelope (`type: "scene"`, `version: 1`, `children`). Change a node's text without changing its ID: endpoints reference the node's boundary, not a precomputed pixel position. Curve control points and the waypoint are local coordinates; adjust them when rerouting.

Write the complete scene to `scene.json` as compact UTF-8 JSON. For example, use `writeFileSync('scene.json', JSON.stringify(scene), 'utf8')` with Node's `node:fs`. Serialize the whole scene once, without indentation or per-element line breaks; leave whitespace inside text values intact. Verify the saved file directly if formatting matters: successful validation or rendering does not check compactness.

```sh
retikz validate scene.json --json
retikz render scene.json -o drawing.svg
```

Start with the example for fields you already have; query only the part you need to change. The CLI package key is `core`, not the npm name `@retikz/core`. If the component is known, go directly to its author field: `retikz schema core node --path style.font` gives the font fields together. For several adjacent unknowns, query their common parent once at the needed depth; don't re-query children already shown. Use the [component manifest](manifest.json) for unknown names. Avoid `--depth 0` for ordinary field lookup.

Domain composites require their own registered provider; they are not Kernel primitives.
