---
paths:
  - "frontend/src/index.css"
  - "frontend/src/theme/**"
  - "frontend/icons/**"
  - "frontend/public/**"
  - "frontend/index.html"
---

# Design and layout

Before changing these files, read `docs/design.md`, whose table at the top is its settled decisions.

What fails here without a word, each told in full in its doc:

- **A new theme has more lists to join than it looks**, and the one that fails quietly stamps nothing: the theme is offered, chosen and stored, then repainted after the bundle mounts on every load.
- **Choosing any theme takes every custom property off the root's inline style**, where a theme of your own lives. Anything else that sets a `--*` inline on `<html>` goes with it.
