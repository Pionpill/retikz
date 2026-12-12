---
name: retikz
description: Use the installed Retikz CLI to validate and render JSON scenes, diagnose errors and discover providers. For Core drawings, load only the missing retikz and retikz-core SKILL.md entries together.
---

## Start with the task

Read only permitted packages' `skills/` trees or their matching registered copies, never root READMEs, package metadata, declarations, source or builds. Query schemas only for permitted packages.

For Core, reuse the loaded `retikz-core` guide or read `node_modules/@retikz/core/skills/retikz-core/SKILL.md` once. Follow its complete workflow. For other packages consult the [package reference](references/packages.md) as needed.

Use the local executable directly; probe only on failure. Write compact UTF-8 JSON, validate and export in one shell. For example (POSIX):

```sh
cli=./node_modules/.bin/retikz
"$cli" validate scene.json --json && "$cli" render scene.json -o figure.svg --json
```

PowerShell: `.\node_modules\.bin\retikz.cmd`. Render only requested formats (`.png` for Canvas, DPR 1 for frame pixels). Report paths and diagnostics from receipts; check the drawing itself for layout and content.

## Diagnose a problem

- **Unknown field:** follow the receipt's JSON Pointer into the original IR. An absent path is not a root pointer. Query only that branch with `retikz schema <package> <component> --path <field>`. Depth defaults to 1.
- **Unavailable output:** run `retikz doctor --json`. Native Canvas provides PNG and accurate text metrics. With `data.measurer: "fallback"`, SVG uses estimated metrics. For PNG or native metrics, install the matching optional dependencies and recheck.

Render accepts `--theme light|dark` (or another registered theme), PNG also accepts `--dpr` and `--bg`. Use `-` for UTF-8 JSON on stdin.
