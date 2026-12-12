---
paths:
  - "backend/src/HobbyTracker.Api/Services/AuthService.cs"
  - "backend/src/HobbyTracker.Api/Controllers/AuthController.cs"
  - "backend/src/HobbyTracker.Api/Infrastructure/ExternalSignIn.cs"
  - "backend/src/HobbyTracker.Api/Services/SignUpService.cs"
  - "backend/src/HobbyTracker.Api/Controllers/SignUpController.cs"
  - "backend/src/HobbyTracker.Api/Infrastructure/AdminOnly.cs"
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
- **`context.Fail()` in `OnCreatingTicket` does nothing.** The generic OAuth handler never reads it and signs the browser in as nobody. Throw, and `OnRemoteFailure` says where the browser goes.
- **A sign-in that fails is logged by `ExternalSignIn` or not at all**: the handler's own line is under the level the framework is logged at.
- **A role sealed into the cookie is believed until the cookie runs out**, thirty days. Ask the account on each request, as `AdminOnly` does.
- **Whatever the sign-in page asks before `useForgetSession` is never answered**, for the people who have just signed out or deleted an account: emptying the cache takes a question on its way with it.
