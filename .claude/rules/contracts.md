---
paths:
  - "backend/src/HobbyTracker.Api/Contracts/**"
---

# Contracts

Before changing these files, read `docs/board.md`, **The board and its API**, and `docs/api.md`, which a route added or changed updates.

What the API accepts and returns. Controllers speak these alone; a provider's wire types and EF entities never appear here.

What fails here without a word, each told in full in its doc:

- **Validation attributes go on a record's primary-constructor parameters**, not `[property:]` targets. MVC throws `InvalidOperationException` rather than skipping them.
