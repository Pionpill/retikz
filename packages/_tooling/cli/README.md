# @retikz/cli

A Node.js host for Retikz scenes. Install the package to get the `retikz` command.

```sh
retikz doctor --json
retikz schema
retikz schema core
retikz schema core node
retikz validate scene.json --json
retikz render scene.json -o figure.svg --theme dark
retikz render scene.json -o figure.png --dpr 2 --bg white
```

For a runnable scene, use the example in the retikz-core Skill shipped with @retikz/core. Pass `--theme light|dark` on `render` to override the scene's theme mode; omitting `--theme` keeps the IR's own `theme.mode` (defaulting to `light`). The optional `@napi-rs/canvas` dependency is normally installed automatically. When available it measures text for both SVG and PNG; otherwise SVG uses estimated metrics. PNG requires a working native backend. Check `data.measurer` with `retikz doctor --json`. Pass `--json` for one receipt on stdout; exit codes: 0 success, 1 unexpected failure, 2 usage, 3 input, 4 required package or Canvas unavailable, 5 file I/O. The [retikz Skill](skills/retikz/SKILL.md) accompanies this package; installing the npm package alone does not register it with your agent host.

For multiple outputs in one process, import `describeSchema`, `prepareDiagram`, `renderPrepared` (SVG), `renderPng`, `renderSvg`, `RetikzCliError`, `RetikzCliErrorCode`, and `isRetikzCliError` from `@retikz/cli` and reuse the prepared scene.
