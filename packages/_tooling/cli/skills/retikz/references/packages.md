# Packages and commands

| Package                 | Contents                                     | Supported commands                                                                         |
| ----------------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `core` (`@retikz/core`) | Kernel scenes and built-in drawing elements. | `retikz schema core` lists names; `retikz schema core node` returns the node input schema. |

Use `retikz doctor --json` to inspect installed versions and backends. Use `retikz validate scene.json` for the entire scene and `retikz render scene.json -o drawing.svg` for SVG (or PNG with native Canvas). Schema lookup does not install packages or register providers.
