---
name: retikz-core
description: Create Retikz Core diagrams as compact JSON IR and export SVG or Canvas PNG. Includes a working scene, styles, paths and CLI commands.
---

Start drawing from this guide. Skip setup probes, examples and schema calls unless blocked.

## Start with a complete scene

Draw the requested content first. Use spacing and contrast for hierarchy; skip decorative icons, panels and repeated captions unless they convey information. Preserve required labels and distinctions.

Use node anchors for connections and let Core trim the line and orient the arrow. Each directed path needs its own `arrow`: **`defaults.path.arrow` styles existing arrows but never creates them**. Start with the built-in arrow size; explicit length and width scale with stroke width.

```json
{
  "type": "scene",
  "version": 1,
  "viewBox": { "x": 0, "y": 0, "width": 360, "height": 120 },
  "children": [
    { "type": "node", "id": "a", "position": [70, 60], "text": "A" },
    { "type": "node", "id": "b", "position": [290, 60], "text": "B" },
    {
      "type": "path",
      "arrow": { "end": { "shape": "stealth" } },
      "children": [
        { "type": "step", "kind": "move", "to": { "id": "a", "anchor": "right" } },
        { "type": "step", "kind": "line", "to": { "id": "b", "anchor": "left" } }
      ]
    }
  ]
}
```

Coordinates increase right and down. Nodes center on `position`; side anchors are `left`, `right`, `top`, `bottom`. Box fields are siblings on the node: `{"layout":{"minimumSize":{"width":96,"height":40}},"cornerRadius":8}`. For unboxed text use transparent stroke and fill as below.

## Share styles before generating children

For repeated labels, define a scope before the loop. Emit only overrides; spreading a shared style repeats it in JSON. `style.font` accepts e.g. `{family:'Microsoft YaHei, sans-serif',size:16,weight:'bold',style:'italic'}`.

```js
const labels = {
  type: 'scope',
  defaults: {
    node: { style: { stroke: '#00000000', fill: '#00000000', textColor: '#183b39', font: { size: 16 } } },
  },
  children: [],
};
scene.children.push(labels);
for (const [x, y, text] of points) labels.children.push({ type: 'node', position: [x, y], text });
```

Use `defaults.node.layout` and `defaults.path.style` similarly. Defaults belong on scopes, never the scene root. Preserve paint order and keep connected elements together. Skip scopes that cost more than they save.

## Geometry

Use textless nodes for simple shapes instead of tracing their outlines. For a dot set `shape:'circle'` and `layout:{padding:0,minimumSize:{width:8,height:8}}` (diameter 8). For a rectangle use the default shape and `cornerRadius:0`. Set stroke and fill explicitly inside text scopes.

For free paths use `to: [x,y]` instead of an anchor. Start with a move, then add at least one step. Close filled outlines with `{type:'step', kind:'cycle'}`. Set label fonts and colors on the label.

Draw smooth outlines with a few quadratic (`kind:'curve', control, to`) or cubic (`kind:'cubic', control1, control2, to`) steps instead of dense line samples. Keep required crossings and extrema as endpoints; controls are not waypoints. Preserve measured vertices and sharp corners.

For ticks, grids or hatching, collect `move` / `line` pairs in one path per style. Separate strokes that overlap or need their own arrows, labels or targets. Give IDs to referenced elements, not every static stroke.

Path style example: `style:{stroke:'#486476',strokeWidth:2,dashPattern:[6,4],fill:'#00000000'}`.

## Deliver from one source

Serialize once with `JSON.stringify(scene)` (no indentation). In one shell, run the generator, validate, export only requested formats and check the result. Stop at the first error. PowerShell (SVG):

```powershell
$cli = '.\node_modules\.bin\retikz.cmd'
& $cli validate scene.json --json
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
& $cli render scene.json -o result.svg --json
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
[xml]$svg = Get-Content result.svg -Raw -Encoding UTF8
$svg.svg.viewBox
```

For Canvas use `-o result.png` instead of the SVG output and omit XML checks. Use receipts for paths and diagnostics. Review layout, connections and text together. Select relevant elements rather than printing entire files.

## Only if needed

See the [manifest](manifest.json) for unknown components. Query missing fields once with `retikz schema core <component> --path <field>`, not the whole scene.

For missing patterns: [curves and fills](examples/path-steps.json), [shared styles and waypoints](examples/showcase.json), [computed routes](scripts/generate-scene.js).
