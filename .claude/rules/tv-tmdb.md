---
paths:
  - "backend/src/HobbyTracker.Api/Services/TvCatalogService.cs"
  - "backend/src/HobbyTracker.Api/Services/TvOnMediaAdded.cs"
  - "backend/src/HobbyTracker.Api/Controllers/TvController.cs"
  - "backend/src/HobbyTracker.Api/Domain/TvShow.cs"
  - "frontend/src/hobbies/tv.ts"
  - "backend/src/HobbyTracker.Api/Integrations/Tmdb/**"
  - "backend/src/HobbyTracker.Api/Data/SeedData.cs"
---

# Television, from TMDB

Before changing these files, read `docs/tv-tmdb.md`, after `docs/movies-tmdb.md`, which it assumes.

What fails here without a word, each told in full in its doc:

- **TMDB numbers films and shows separately, so one shared source row makes film 1396 and show 1396 the same row**, with no error: the `23505` recovery hands back the film. `tmdb-tv` is a fourth source row and `mal` a fifth, and a second provider for an existing hobby needs one too.
