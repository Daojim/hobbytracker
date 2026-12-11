---
paths:
  - "frontend/src/journal/**"
  - "backend/src/HobbyTracker.Api/Services/LogEntryService.cs"
  - "backend/src/HobbyTracker.Api/Services/NoteService.cs"
  - "backend/src/HobbyTracker.Api/Services/*CatalogService.cs"
  - "backend/src/HobbyTracker.Api/Services/HltbService.cs"
  - "backend/src/HobbyTracker.Api/Services/PictureFormat.cs"
  - "backend/src/HobbyTracker.Api/Controllers/NotePicturesController.cs"
  - "frontend/src/lib/shrink.ts"
---

# The journal

Before changing these files, read `docs/journal.md`, whose drawer section opens with its settled list.

What fails here without a word, each told in full in its doc:

- **A read that carries a pass's notes has to `ThenInclude` their pictures**, or every note arrives with none and nothing fails. A new read joins `ReadsThatCarryNotes` in `NotePicturesEndpointTests`, which proves each brings its pictures and never their bytes.
- **The test server keeps no `[RequestSizeLimit]`, and `MultipartBodyLengthLimit` limits each part of a form, not the request.** A backend test of a size limit passes because something else refused. Prove one against Kestrel in the e2e suite, with `Expect: 100-continue`.
