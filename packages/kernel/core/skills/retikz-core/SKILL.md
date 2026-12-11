---
name: retikz-core
description: Draw a Kernel JSON scene with nodes, coordinates, paths and scopes, without a framework or diagram provider.
---

Use the [request and response example](examples/showcase.json) as a working drawing. Follow the solid arrows from Client through Gateway to Service; the dashed return path bypasses Gateway. It uses all four built-in Kernel scene child types:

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

Choose an exact name from the [component manifest](manifest.json), then query its input contract with `retikz schema core <name>`. If the installed version differs, list its names with `retikz schema core`. Domain composites require their own registered provider; they are not Kernel primitives.
