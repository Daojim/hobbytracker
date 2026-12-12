---
paths:
  - "backend/src/HobbyTracker.Api/Services/AuthService.cs"
  - "backend/src/HobbyTracker.Api/Controllers/AuthController.cs"
  - "backend/src/HobbyTracker.Api/Services/AccountService.cs"
  - "backend/src/HobbyTracker.Api/Controllers/AccountController.cs"
  - "backend/src/HobbyTracker.Api/Infrastructure/SessionValidator.cs"
  - "backend/src/HobbyTracker.Api/Program.cs"
  - "frontend/src/shell/**"
  - "frontend/src/account/**"
---

# Auth and scoping

Before changing these files, read `docs/auth.md`, **The five traps** first.

What fails here without a word, each told in full in its doc:

- **Options captured from `builder.Configuration` while `Program.cs` runs miss any source added afterwards**, which is what `ApiFactory` does. Resolve `IOptions` inside the configuring lambda: once it was all 153 endpoint tests 500ing on an empty ClientId.
