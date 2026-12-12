---
paths:
  - "backend/src/HobbyTracker.Api/Domain/**"
  - "backend/src/HobbyTracker.Api/Data/**"
  - "backend/src/HobbyTracker.Api/Services/**"
  - "backend/src/HobbyTracker.Api/Infrastructure/JournalClock.cs"
  - "frontend/src/lib/time.ts"
  - "frontend/src/lib/release.ts"
  - "frontend/src/lib/passDate.ts"
---

# Data model and time

Before changing these files, read `docs/data-model.md`, for the schema, Table-Per-Type, a pass's history and the journal clock.

What fails here without a word, each told in full in its doc:

- **`builder.ToTable("games", …)` is the whole of what makes EF choose Table-Per-Type.** Delete it and EF falls back to Table-Per-Hierarchy, every hobby's columns folded into `media`, and nothing errors.
- **Npgsql writes only an offset-0 `DateTimeOffset` to `timestamptz`.** Anything else throws `ArgumentException`: a 500, not a validation error.
- **The year filter is a range, never an `EXTRACT`.** `date_part('year', …)` on a `timestamptz` reads the session's timezone, so one query answers differently by how the connection was opened.
- **A pass's status written around `SaveChanges` leaves no history.** `StatusHistoryRecorder` is an interceptor, so `ExecuteUpdate`, raw SQL or a context built without it moves a pass with no `status_changes` row. Anything that writes `status` in bulk, an import included, goes through tracked entities.
- **A finished pass moved in place reads to the history as a finish put back**, and the row that recorded its finish is erased. Leave a finished pass alone and insert, as a replay does.
- **A null `media.release_precision` means nobody has asked a provider, and reads as released.** `Unknown` is the other claim, asked and no date. Backwards, a migration empties every Backlog on deploy day.
- **A column a migration adds to a provider's table stays empty until that provider's refresh runs**: CLAUDE.md's **What fails silently** has the routes.
