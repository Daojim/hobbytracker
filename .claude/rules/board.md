---
paths:
  - "backend/src/HobbyTracker.Api/Services/LibraryService.cs"
  - "backend/src/HobbyTracker.Api/Services/BoardPositions.cs"
  - "backend/src/HobbyTracker.Api/Services/PassOrder.cs"
  - "backend/src/HobbyTracker.Api/Controllers/LibraryController.cs"
  - "frontend/src/board/**"
  - "frontend/src/pick/**"
---

# The board

Before changing these files, read `docs/board.md`, whose Settled table and **Query keys, ordering, and the traps** come first.

What fails here without a word, each told in full in its doc:

- **Project board rows with member-init, never a positional record.** EF can decompose `new BoardRow { A = … }` and push a later `Where` or `OrderBy` into SQL; a positional record is opaque, and every filter on the latest entry fails to translate, as an empty library rather than an error.
- **TPT downcasts live in the terminal projections, never in `BoardQuery`.** Every `Where` and `OrderBy` goes through `BoardQuery`, so a downcast that stops translating there empties the whole board with no error.
- **The sort and the year belong in the query key**, not only the request, or the cache serves the old order while claiming the new one. A move invalidates the column's prefix and `'years'`, never the fully-qualified key.
- **Two cards with one media id leave the survivor undraggable** until a reload, since dnd-kit keys its draggables by id; a stale view rendered for one frame is enough. A move removes the inactive views of both columns rather than marking them stale (**A card mounted twice**).
