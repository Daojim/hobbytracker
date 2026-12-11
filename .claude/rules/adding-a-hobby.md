---
paths:
  - "frontend/src/hobbies/**"
  - "frontend/src/shell/hobbies.ts"
  - "backend/src/HobbyTracker.Api/Data/SeedData.cs"
---

# A hobby's words

Before changing these files, read `docs/adding-a-hobby.md`, the checklist a new hobby follows.

Every word a hobby owns lives in its one file here, and nothing ever branches on the slug.

What fails here without a word, each told in full in its doc:

- **A `TitleDetail` field a hobby leaves empty and one it has no idea of look identical**, which is why `journal.fields` is stated rather than inferred: an unenriched game has no platforms either, and inferring hides the control (`docs/movies-tmdb.md`).
