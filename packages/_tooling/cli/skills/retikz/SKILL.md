---
name: retikz
description: Author, diagnose and render Retikz JSON scenes using the schema and providers available in the installed retikz CLI.
---

Use the installed project CLI: `pnpm exec retikz`, or invoke the same local binary directly if the package manager is absent from PATH (`./node_modules/.bin/retikz` on POSIX, `.\node_modules\.bin\retikz.cmd` in PowerShell). Both launch the installed project version. If the launcher is unavailable, report which local command actually ran; the renderer does not require reinstalling a package manager.

For a Core drawing, start with the runnable authoring pattern in `node_modules/@retikz/core/skills/retikz-core/SKILL.md`. The [package and command reference](references/packages.md) is for discovery; you don't need to enumerate packages or schemas to use a known component. If a field is unclear, request just that branch: `retikz schema core node --path style.font`. Depth defaults to 1; avoid asking for the entire recursive contract unless needed.

1. Write the complete scene once as compact UTF-8 JSON (`JSON.stringify(scene)`); preserve whitespace within strings.
2. Run `retikz validate scene.json --json`. Inspect errors and warnings separately. A reported JSON Pointer locates the original IR value; an absent path is not a root pointer.
3. Render each requested output from the same file: `retikz render scene.json -o figure.svg --json` or `retikz render scene.json -o figure.png --json`. PNG at DPR 1 uses the frame's pixel dimensions. Inspect the actual artifacts for content and layout; stdout is a receipt, not the image. If a command record is requested, capture the actual invocations and receipts as they run. Use the receipts for exit status and artifact paths; reserve additional checks for what the receipts cannot verify, such as requested dimensions, connectivity or label placement.

Use `retikz doctor --json` to diagnose capabilities. Native Canvas supplies accurate text metrics and PNG. If doctor reports `data.measurer: "fallback"`, SVG still works with estimated metrics; for PNG or native metrics install optional dependencies for the same CLI version and recheck. Use built-in themes unless the host registered another. Render accepts `--theme light|dark`, PNG also accepts `--dpr` and `--bg`; use `-` in place of a filename for UTF-8 JSON on stdin.
