---
name: retikz
description: Author, diagnose and render Retikz JSON scenes using the schema and providers available in the installed retikz CLI.
---

Use `retikz doctor --json` to inspect installed versions and available formats. Prefer native text measurement for font-sensitive layouts. The package manager normally installs the optional `@napi-rs/canvas` dependency with the CLI, and Retikz uses it automatically for SVG and PNG layout. If `data.measurer` is `"fallback"` and native metrics or PNG are needed, install optional dependencies in the same environment as the CLI (for a local npm installation: `npm install --include=optional @retikz/cli@<installed-version>`, using the version reported by doctor). Run doctor again and check for `"canvas"` before rendering; if native bindings are unavailable, SVG still works with estimated metrics.

- See the [package and command reference](references/packages.md). List packages with `retikz schema`, then list components with `retikz schema core`. Inspect direct properties with `retikz schema core node`; for a specific question go straight to the author field, e.g. `retikz schema core node --path style.font`. Depth defaults to 1 from the selected field; increase it if needed. Generally avoid `--depth 0`: it returns the complete contract. For node and path authoring, use the retikz-core Skill shipped with @retikz/core.
- Use built-in themes unless the host explicitly registers a named theme. Docs preview theme names do not automatically exist in the standalone CLI.
- Write generated Retikz scene files directly as compact UTF-8 JSON (e.g. `JSON.stringify(scene)` without indentation or per-element line breaks). Do not pretty-print them or strip whitespace from text values.
- Run `retikz validate scene.json --json`. Schema export cannot check every runtime reference or compilation constraint. Inspect errors and warnings separately; when a JSON Pointer is present, edit that value in the original IR. An absent path is not a root pointer.
- Use `retikz render scene.json -o figure.svg --json` (optional `--theme light|dark`) or select PNG by output extension when doctor reports native Canvas available (optional `--dpr <scale>` and `--bg <color>`). Pass `-` instead of a filename for UTF-8 JSON on stdin. Read the artifact at the returned path; stdout is the receipt, not the image.
