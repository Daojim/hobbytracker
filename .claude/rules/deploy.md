---
paths:
  - "Dockerfile"
  - ".dockerignore"
  - "deploy/**"
  - "backend/src/HobbyTracker.Api/Infrastructure/PublicOriginMiddleware.cs"
---

# Deployment

Before changing these files, read `docs/deploy.md`, the source of truth, runbook included. A request to deploy is not a request to merge.

What fails here without a word, each told in full in its doc:

- **Data Protection falls back to keys held only in memory when its directory is not writable**, in a log line nobody reads, and every redeploy signs everybody out.
- **A new required variable in `deploy/compose.yml` does not reach a deployment that exists**: `.env` lives on the server, so `${NEW_THING:?…}` fails at interpolation and nothing starts. The quiet version is the same variable without `:?`.
- **`OPENCRITIC_API_KEY` is that quiet version on purpose**: without it a server shows OpenCritic's link alone on every game, with no error and no log line.
