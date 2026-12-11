---
name: retikz-core
description: Draw a Kernel JSON scene with nodes, coordinates, paths and scopes, without a framework or diagram provider.
---

A minimal fixed-frame scene with styled text and an anchored connection:

```json
{
  "type": "scene",
  "version": 1,
  "viewBox": { "x": 0, "y": 0, "width": 360, "height": 120 },
  "children": [
    {
      "type": "node",
      "id": "a",
      "position": [70, 60],
      "text": "A",
      "layout": { "minimumSize": { "width": 80, "height": 40 } },
      "style": { "fill": "#e5f2f1", "textColor": "#183b39", "font": { "size": 18 } }
    },
    { "type": "node", "id": "b", "position": [290, 60], "text": "B" },
    {
      "type": "path",
      "style": { "strokeWidth": 2 },
      "arrow": { "end": { "shape": "stealth" } },
      "label": { "text": "edge", "side": "top", "distance": 8, "font": { "size": 14 } },
      "children": [
        { "type": "step", "kind": "move", "to": { "id": "a", "anchor": "right" } },
        { "type": "step", "kind": "line", "to": { "id": "b", "anchor": "left" } }
      ]
    }
  ]
}
```

Scale the frame and layout in scene units; PNG at DPR 1 gives the frame's pixel dimensions. Built-in arrowhead length and width scale with the host path's stroke width: increasing the stroke already enlarges the head. For ordinary connectors leave the head dimensions unset initially. A label has its own `font` and `textColor`, not a node `style` object.

For grouped or curved routes see the [request and response example](examples/showcase.json). It uses all four built-in Kernel scene child types:

| Element      | How the example uses it                                                                                                                                                                                                                       |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `scope`      | Groups the exchange in one local coordinate system. Change the scope position to move nodes, waypoints and routes together.                                                                                                                   |
| `node`       | Gives each participant a stable ID, visible text, a position and a styled frame. Coordinates locate its center; x increases rightward, y downward.                                                                                            |
| `coordinate` | Names a point on the return lane without drawing a box or a label. Reuse its ID wherever a step needs this waypoint.                                                                                                                          |
| `path`       | Joins facing node anchors with move and line steps for the outward requests. The return combines two curves with straight segments through the waypoint. Its dash pattern, end arrow and path label describe the return without another node. |

Keep the scene envelope (`type: "scene"`, `version: 1`, `children`). Change a node's text without changing its ID: endpoints reference the node's boundary, not a precomputed pixel position. Curve control points and the waypoint are local coordinates; adjust them when rerouting.

Save the edited scene as `scene.json` and use the Retikz CLI:

```sh
retikz validate scene.json --json
retikz render scene.json -o drawing.svg
```

Start with the example for fields you already have; query only the part you need to change. The CLI package key is `core`, not the npm name `@retikz/core`. If the component is known, go directly to its author field: `retikz schema core node --path style.font` gives the font fields together. For several adjacent unknowns, query their common parent once at the needed depth; don't re-query children already shown. Use the [component manifest](manifest.json) for unknown names. Avoid `--depth 0` for ordinary field lookup.

Domain composites require their own registered provider; they are not Kernel primitives.
