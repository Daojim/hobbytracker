---
paths:
  - "backend/src/HobbyTracker.Api/Integrations/Mal/**"
  - "backend/src/HobbyTracker.Api/Services/AnimeCatalogService.cs"
  - "backend/src/HobbyTracker.Api/Services/MalRelevance.cs"
  - "backend/src/HobbyTracker.Api/Controllers/AnimeController.cs"
  - "backend/src/HobbyTracker.Api/Domain/Anime.cs"
  - "frontend/src/hobbies/anime.ts"
---

# Anime, from MAL

Before changing these files, read `docs/anime-mal.md`, whole: it is nobody's sibling.

What fails here without a word, each told in full in its doc:

- **A MAL node carries `id`, `title` and `main_picture` whatever `fields` asks for, and nothing else.** A column added to `anime` without its word in `MalClient.Fields` fills with nulls for ever, which look like MAL having nothing to say. `MalClientTests` asserts the list.
- **MAL answers `0`, not null, for a figure nobody has filled in.** `ck_anime_counts_positive` and `ck_anime_mean_score_range` refuse the write, so an ordinary search becomes a 500.
