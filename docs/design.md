# Design and layout

> Part of the HobbyTracker brief. The root is [`CLAUDE.md`](../CLAUDE.md) — how to work here, the
> boot traps, the map, and the decisions and traps that cross areas. Its map says which of these
> files a change needs.

**Most of what follows was picked by the user from rendered options, and where it was, its values
are the picked prototype's, class for class**, so changing one is a new workshop rather than an
edit by eye (`docs/plans/rules.md`). How each was picked — the options it was rendered against,
the pages, the dates and the built page measured against the prototype — is in its feature's
section of `docs/plans/games-board-next.md`, the archive. This file keeps what was picked, why,
and what fails quietly.

## Design system

The board wears a real design: **Shelf** — borderless cards lifting on a shadow, a warm ground,
columns as tinted wells — in **Public Sans**, with eight themes behind a palette in the header and
two densities in Settings beside it.

| | |
|---|---|
| Look | **Shelf**, chosen from a rendered mockup rather than a description |
| Type | **Public Sans**, self-hosted through `@fontsource-variable` |
| Themes | **Eight + System**: Shelf Light, Frost, Almanac, Dusk, Blood Red, Shelf Dark, Console, Ember; and **one of your own**, made from any of them |
| Registers | **Three lights, two mid-tones, three darks.** Dusk and Blood Red are the mid ones — neither paper nor near-black — and Blood Red is the warm one at 0.0414 against Dusk's 0.0580 |
| Red | **Two themes, and they are opposite constructions.** Ember is neutral charcoal wearing red as its accent; Blood Red *is* the red, and puts gold on it. Neither is forced on the other six |
| HLTB | **One blue on every theme** — the estimates are that site's numbers. See **A fixed chip and a mid-tone theme** |
| Accent | **A per-theme token.** There is no brand colour. It is what a tile's + ▶ ✓ turn under the cursor, on the hover fill, held at 4.5:1 there on every theme; at rest, the name of a search result already on your board, which opens its journal, because the strip mixes names that open with names that do not, picked knowing it is red on Ember; and the tick beside the column a pass is in, in the list the journal's heading opens, a mark rather than text |
| Rating | **Coloured by what it says** — under 6 red, 6–8 orange, 8 and over yellow |
| Danger | **Never colour alone** — a filled chip the accent never wears |
| Density | Comfortable / Compact, a setting rather than a decision |
| Journal | **Drawer or modal**, a setting; one dialog either way. **A modal by default**, and **below 768px the drawer's full screen whichever is chosen**. See **Settings and the palette** |
| Theme | **A palette in the header, opening the list** of names and hints in a dropdown of its own, out of Settings: **the user's own answer**. Your own is a tenth choice in it |
| A theme of your own | **Three colours, the ground, the card and the accent, made from one of the eight, and the other seventeen worked out as that theme works them out**: a colour between two others stays as far between them, and one there to be read keeps its hue and has its lightness solved until it reads on the new card as it did on the old. **A tinted warning under the colour a failing pair answers to, and the theme can still be kept**, because it is your own screen: *Hard to read* against text's 4.5:1, *Hard to see* against a mark's and a stripe's floors, from **one list of seventeen pairs that `index.css.test.ts` reads too**. **One, per browser, never on a share**; *Your own · From Shelf Dark* a tenth choice in the palette's list, *Make your own…* or *Edit…* under it in the accent; **a panel beside the board with no scrim**, the board repainting as you pick and a press on it doing nothing, a sheet over half a phone's screen; the browser's swatch and a box for a typed colour; *Made from* keeping your three. **Kept as the twenty values worked out, so the pre-paint script only copies**, and `THEMES` stays the eight and System. See **A theme of your own** |
| Settings | **A dialog behind a gear beside the palette, the user's addition: 768 wide from 768px, the user's pick over 672**, *Every board* beside this board's settings and *Your data* across the foot, the user's pick, each choice one line. **Seven settings, each a store per browser that its reader subscribes to**: your pace with *Clear*, which forgets both answers; what a card shows, which a share ignores; which board `/` opens on; which boards the header names, never the one you're on; dates day first, the time of day as it was; skipping the wheel's spin; and the games hidden from Discover. **And *Sign-up*, the admin's alone**, the one line there about the app rather than this browser. A board's setting only where the board has it. See **Settings and the palette** |
| Width | The board stops widening at 2000px and puts the pixels into the cards. **16px of gutter on a phone**, 24 from 768px |
| Columns | **One at a time on a phone, two across from 768px, every column from 1280px** — five, or fewer with some taken off in Settings. Four at 768 left each one 168px; five at 1280 is 234px, chosen from screenshots |
| On a phone | **One column at a time below Tailwind's `md`, chosen from a segmented switcher pinned to the top of the screen**: every column's name over its count, the current one raised, and it takes a dropped card. A finger holds still for a quarter of a second to drag, so a swipe scrolls; a mouse still drags from 8px. **A column not shown is not mounted**, because a hidden one is still a drop target. See **On a phone** |
| Column hours | **A muted line of its own under each heading**, and on a phone beside the sort control, where the hidden heading was. See **Hours in the column headers** |
| Collapsing a column | **The journal's chevron before every column's heading, side by side**, down open and right collapsed, and a collapsed column is its header with no cards, its hours and sort control kept. The calendar folds by the same arrow. See **Collapsing a column** |
| How long | **A quiz behind a link under the estimates, the user's own idea over a date under every estimate** — not a calculator always open: two questions, then a sentence with a date in it. See **How long will it take me?** |
| Stats | **Four tiles of numbers, then panels two across in the board's wells**: covers by month, a column per rating, a bar per game either side of its estimate, and the backlog oldest first. See **Stats** |
| Coming soon | **Two of the board's tracks wide**, laid out on the board's own grid, so its right edge lands on a grid line however many columns there are, **and a month at a time too**, from *Agenda · Month* at its heading's end: covers alone on the same two tracks, and on a phone a mark per title. See **The calendar's month** |
| Settings toggles | **Real checkboxes, tinted with the accent.** Squares drawn to match the dots of the other choices were rendered first and lost: at 8px a square barely differs from a dot, and an unticked one all but vanished on the dark themes |
| Sharing | **A Sharing group holding one row that opens a dialog**, in the board's half of the Settings dialog: the address and Copy, the columns beside the rest, and *Stop sharing*, which asks first in the delete tint. See **Sharing a board** |
| A share | **A banner across the top, the user's pick over the recommended heading, then the board under the owner's name** when they ticked it, which is never in the banner. **A share addresses nobody**: twelve phrases written to the owner have a second form. ***Make your own →* only while somebody new could make one**, the user's pick over leaving it there. See **Sharing a board** |
| Your data | **Across the foot of the Settings dialog, the user's pick**: *Download a spreadsheet*, a download glyph and what the file holds under it, where the board has one, then *Delete my account…*. See **Your data** |
| Deleting your account | **A tinted row, on every board, that opens into the warning**: what it takes in each hobby's words, a word to type, and a filled button. Afterwards the sign-in card reads *Account deleted*. See **Deleting your account** |
| The sign-in page | **The card says *HobbyTracker* and the README's first line**, its nouns the built boards' `titleNoun(2)`, so a fifth board joins by being built; **no credits line, the user's pick**. **The README's hero beside the card from `lg`, and the journal and Stats side by side under them with their tops at the first screen's foot: three pictures, the user's pick over the hero alone**; one column below `lg`, the card first, so both providers are on a phone's first screen. **Every picture on the README's soft backdrop made from the theme's own ground and accent**, and **light or dark by the root's computed `color-scheme`, never the device's**, which a `<picture>` would follow. Copies made for the page at the widths it draws them, in `srcset`, fingerprinted by Vite; never the GIF. **After a delete the card alone, and a share's two cards as they are.** **While sign-up is closed a line under the buttons says so, and a sign-in refused for it is the card alone, headed *Sign-up is closed***, the user's picks over saying nothing until somebody is refused and over the whole page with a notice. **Signing in comes back to the address the gate turned away; signing out carries none**, so it opens the board that opens first. See **The sign-in page**, and `docs/auth.md` |
| What's new | **A changelog beside `docs/history.md`, `frontend/src/news/changelog.ts`, in the app's own words, oldest first, each entry a slug of the day it deployed and a name, kept for good once shipped**, and a test holding every `history.md` entry from #23's to its app entries. **Seen per account, `users.seen_change`, and when opened**: the word *What's new* first in the header's top right from 768px, in the accent in *Sign out*'s frame, opening a panel 416 wide under its right edge; below 768px a line under the nav, *New*, the newest's heading and *and more*. A heading and a sentence an entry, never a count, gone once opened; nothing offered to a new account; every account there when it shipped shown its first entry once; and the month before it written up too, the user's pick. **A page learns it is behind by the bundle's own name** when it comes back into view, after every frontend deploy, and says *Updated* and *Reload* in the word's place; *Make your own…* on one says why in the palette's list. **Nothing reloads by itself.** Settings' *What's new* last in *Every board*, every entry newest first in a dialog, and reading it counts as seeing them. Never on a share or the sign-in page. See **What's new**, `docs/deploy.md` and `docs/auth.md` |
| Searching your notes | **A *Titles \| Notes* switch beside the search box**, a card per title with its cover for the notes found, **the accent at 25% behind each word found, the user's pick over bold**, and a bar of the accent beside the note the journal opens at. See **Searching your notes** |
| What should I play next? | **A dialog opened by a die and *Pick* in Backlog's header, the user's pick over a sentence under the search box**: two rows of chips, a line saying what is in the draw, then a wheel of up to eight covers or three suggestions as rows. **576 wide and centred from 768px, with a 400 wheel and each length's count on a line of its own**, since the user found the first one squished. See **What should I play next?** |
| Card size | **From its column, not the window** — the cover and the title are sized in `cqi` |
| Nav | **A tab row under the header**: the built boards, then Books and Music dim and marked *Soon*. **Any but the board you're on can be taken off it in Settings.** See **The hobby nav** |
| Icon | **A journal with three of the hobbies stuck on its cover, on Shelf Light's paper, the user's pick over the recommended Telly**: a controller, a TV and headphones as stickers on a black notebook. In a tab, one sticker. See **The icon, and the bar above the page** |
| The bars above and below the page | **Both are the theme's ground**, on Android in Chrome and in the installed app: the status bar from the page's `theme-color`, and the bar at the bottom from **a manifest per theme**, because since Chrome 153 an installed app's navigation bar is its manifest's `theme_color`, read from the copy kept in the app, and no tag reaches it. **A day or so behind a change**, Chrome's own cadence: a check on a launch at most once a day, then the app built again on a charger and Wi-Fi. **Every field but `theme_color` is System's**, the `id` above all, or Chrome would take it for another app. System's bar above follows the device's scheme, and **System keeps Shelf Light's paper at the bottom**, since a bar a day behind could never follow the device at sunset; **a theme of your own takes its base's**, as a manifest is a file. An iPhone ignores the tag. See **The icon, and the bar above the page** |

The user's own words on red, which is the principle the whole theme layer is shaped around:

> Red doesn't have to be on everything, I would rather have one theme that I like personally
> while the other themes are well fit together, rather than forcing red to work with it.

Ember is that theme, and its surfaces are **neutral charcoal rather than red-tinted** — tinting them
was mocked up and rejected by eye, because a red ground shifts the eleven genre hues against it and
those mean something. So red appears where the app is speaking — links, focus, the current choice —
and never behind text or beneath a cover, with one exception the user chose: a word a search of
your notes found wears the accent at 25% behind it, on Ember as on every theme. See **Searching
your notes**. Its accent is `#f2545b`, a true red; it began as a vermilion and read as orange. **On
Ember's near-black surface a red has to sit fairly light to clear 4.5:1 at all** — `#ef4444` lands
at 4.58 and `#e5484d` at 4.38 — so the deeper, more saturated reds are simply not available. A fact
about the ground rather than a preference, and the contrast test is what says so.

### How a theme works

**`src/index.css` is the only file in the app that names a colour.** The exceptions are things a
browser reads before any stylesheet exists: the pre-paint script's bar colours and System's two
`theme-color` tags in `index.html`, the web manifests' colours, one manifest per theme, and the
icon's drawings. Every copy that has to agree with this file is held to it by a test. See **The
icon, and the bar above the page**. Each theme is one block of custom properties; `@theme inline`
turns each into a utility. **The `inline` is the mechanism and not a detail**: without it a utility
resolves to whatever the variable held at build time, so no attribute could change it at runtime.
No component knows a colour, so **adding a theme is a block of values and a line in
`src/theme/theme.ts`** — there is no provider, and a component test still renders without a
wrapper.

- **`system` stores no attribute**, rather than the string `"system"`. A literal there would match no
  palette block *and* would stop `:root:not([data-theme])` matching, so the OS preference would be
  ignored twice over.
- **`color-scheme` is per theme, not once on `:root`.** It is the only thing that themes a range
  input's track, and the rating slider is one — a dark theme under a light OS would otherwise put a
  light track on a dark drawer, visible only inside the drawer.
- **Genre colours are content, not chrome**, and stay in a plain `@theme`: they mean the same thing
  whatever the app is wearing. The `bg-genre-*` class names are load-bearing — `Card.test.tsx` asserts
  on them, the only styling assertion in the suite. **The five `--color-brand-*` values sit in that
  same block** on the same argument, Google's blue meaning Google in every theme. **Note the
  constraint on the names**: `index.css.test.ts` reads tokens with `/^\s*(--[a-z-]+):/`, so a token
  containing a **digit** is silently skipped rather than reported.
- **There are four genre lists, and they may reuse each other's hues.** A board is one hobby, so
  a film's stripe is only ever read against the other films'. **`src/hobbies/palette.test.ts` is
  what holds all of it**: that every genre a built hobby names is painted, that the class names a
  token `index.css` actually defines — Tailwind generates nothing for one that does not, and the
  stripe renders transparent with no error — that every lightness is in `[0.48, 0.75]`, that no
  stripe is fainter than **1.48:1** against any theme's card, and that no two hues *within one list*
  are closer than **0.103**. Both floors are the worst that already ships, the faintest stripe
  (Horror on Dusk) and the tightest pair (anime's Isekai and Mecha), so each catches something new
  being worse than anything agreed. **Raise a floor when what set it is fixed**: the pair one sat at
  0.087 until the games palette moved Strategy away from Adventure, and a floor left below every
  pair that ships catches nothing. The measurement `index.css` asks for is arithmetic the suite
  does.
- **Whether a card has a border is a token too** — shadow does almost nothing against Console's deep
  ground, so Console keeps an outline and the others do not, which would otherwise have needed a
  component to know which theme it was in.
- **The journal's drawer/modal setting is a `@custom-variant`, not a second component.** Both are one
  dialog with one focus trap; only the box changes. Putting it on the root attribute rather than in
  React state is what lets the menu change it without shared state. **The variant is a modal unless
  the root says drawer**, `&:where(:root:not([data-journal='drawer']) *)`, because the modal is the
  default and an absent attribute is what storage refusing outright leaves; and **the card it draws
  is `md:` only**, so a phone's journal is the drawer's full screen whichever is chosen.
- **Rating tones are whole class names** — `ratingTone` in `src/lib/rating.ts` returns
  `text-rating-low` and its siblings in full, never an interpolated `text-rating-${tone}`.
- **Light themes cannot have a yellow.** Nothing yellow enough to be called that clears 4.5:1 on
  near-white, so Shelf Light's high band is a dark gold; the ramp still reads red → orange → gold.
- **An unrecognised stored value falls back** instead of being trusted. Storage outlives the code that
  wrote it, so a theme dropped later would leave the root stamped with a value nothing answers —
  unstyled text on an unstyled ground, the least diagnosable failure available.
- **A theme of your own is the one theme that is not CSS alone.** Its base, one of the eight, is
  stamped as the attribute, so the base's block answers for anything not kept, and its twenty
  values are set inline on the root over that block, where an inline declaration outranks any
  selector, with its `color-scheme`. The bundle works the values out when the theme is kept
  (`theme/derive.ts`) and keeps them under a second key, `hobbytracker.theme.mine`, as the base's
  slug, light or dark, and the twenty, so the pre-paint script only copies: it cannot work
  anything out before the bundle. The choice is `mine` under the first key. **`THEMES` stays the
  eight and System**: the contrast test's palettes and the pre-paint test's grounds are derived
  from it, and a theme of your own has no block for either to find. No source file names its
  colours: they are a person's, worked out at run time and kept in their browser.
- **The twenty tokens are a list, `TOKENS` in `theme.ts`**, in index.css's order, because a theme
  of your own has to say all of them. `palettes.test.ts` holds every block to it, name for name and
  in order, so **a new token has a list to join**, and the test says so.
- **The eight's values reach the bundle as index.css's own text** (`theme/palettes.ts`, through
  `index.css?raw`), for the derivation, which needs each base's twenty. Not a copy beside it, which
  would be a fifth list for a new theme to join; and not read back from the page's computed
  styles, because a production build is free to minify `rgb(0 0 0 / 0.6)` to `#0009`, and the e2e
  suite runs on the development server, where nothing would show it. The text is about 12 KB
  gzipped, and only the panel that makes a theme needs it, so **the panel is loaded when it is
  first asked for**, as the spreadsheet's writer is: the production build puts the panel, the
  colour arithmetic and the text in a chunk of their own, and the main bundle carries none of it.

### The things that fail quietly, and what holds them

Each is invisible in development and each has a test that was checked by breaking it.

- **The pre-paint script in `index.html`.** It stamps the attributes before the bundle loads, or the
  page renders in the default palette and swaps — the flash every themed app gets wrong once, and
  invisible locally where the bundle is warm. It cannot import `theme.ts`, so it repeats the keys as
  literals and `theme.test.ts` asserts the copies still match. It is also the *only* thing that
  applies a stored preference: `useTheme` deliberately does not, so a broken script is a failing test
  rather than a flash. `e2e/theme.spec.ts` blocks the module and asserts the attribute is stamped
  anyway; delete the script and three specs go red.
- **The default journal is said in three places**: `DEFAULT_JOURNAL` in `theme.ts`, the pre-paint
  script's fallback, and the `modal:` variant in `index.css`, which decides what an absent
  attribute draws. Left on a drawer, the script would paint one under a menu saying Modal,
  silently, since `useTheme` applies nothing on mount. `theme.test.ts` runs the script for real in
  jsdom and reads the variant, and both are held to `DEFAULT_JOURNAL`. **jsdom's selector engine
  answers false for every `:not()` inside a `:where()`**, whatever the root says, so the test asks
  the variant as the plain descendant selector it means.
- **`system` and Shelf Dark say the same thing twice**, because CSS cannot alias a media query to a
  selector. `index.css.test.ts` compares the two blocks declaration by declaration.
- **Contrast.** `index.css.test.ts` holds all nine palette blocks to seventeen pairs: the text, the
  quiet text, the accent, danger and the three ratings on the card; the quiet text on the well and
  the ground; the accent on the well, the ground and the hover fill; the delete chip's label on its
  fill; the text and the quiet text on the delete warning's tint; the text on a found word's mark;
  and the mark off the card, which is seen rather than read and held to 1.4:1 where the rest are
  held to 4.5. **153 assertions, and a theme adds seventeen by existing** — **automatically**,
  since `PALETTES` is derived from `THEMES` rather than kept by hand. **The pairs are one list,
  `PAIRS` in `theme/pairs.ts`**, each with its words, its bar and the colour it answers to, because
  the panel that makes a theme of your own warns from the same list; the test iterates it rather
  than keeping a copy that could fall behind the warning. `pairs.test.ts` pins the count at
  seventeen, since a pair taken out of the list to quiet a warning would take it out of the test
  too and leave both green. The test exists because the same mistake happened twice:
  `text-neutral-500` sat at **3.8:1** on the dark theme for the life of the board, and then
  `--danger-fg` was set near-white on every theme, which is right where the fill is a deep red and
  **2.07:1** where the fill is a light salmon. **The fill and its ink move in opposite directions
  per theme.**
- **A genre stripe too faint to see.** The lightness band `palette.test.ts` checks was taken to be
  the guarantee, and it is not. Dusk's card is a mid slate, `#3b4552`, every list's faintest stripe
  is on it, and a magenta at the band's floor, `oklch(0.48 0.2 340)`, measured **1.33:1** there.
  Nothing announces that; the stripe is only hard to find. The games list's own darkest three were
  already fainter on Dusk than anything `index.css` had written down: Beat 'em up 1.61:1, Fighting
  1.63 and Platform 1.72, where the lowest recorded was Beat 'em up on Blood Red at 1.91, and Puzzle
  is 1.85 on Almanac. The suite measures every stripe against
  every theme's `--surface`, held to the faintest that ships, and checks it found all eight themes,
  because a pattern that matched none would pass by measuring nothing. Checked both ways: the 1.33
  magenta put back fails it, and so does the pattern broken.
- **`localStorage` is not in the test globals by default.** jsdom implements it, but Node 22+ declares
  the name itself and the environment will not overwrite a global that already exists — so it is
  present and answers to nothing. `src/test/setup.ts` supplies one, and the condition asks whether the
  thing can *store* rather than whether it is `undefined`, which was the bug in the first attempt.
- **So a spy on `Storage.prototype` refuses nothing.** What `setup.ts` supplies implements the
  `Storage` interface without being a `Storage`, so `vi.spyOn(Storage.prototype, 'setItem')` patches
  a prototype the harness never calls, and a test of storage refusing *passes without storage ever
  refusing*. `hiddenColumns.test.ts`'s refusal case did exactly that — green with the fallback it
  exists for deleted — until it spied on the instance instead, `vi.spyOn(localStorage, 'setItem')`,
  which is what `theme.test.ts` had done all along.
- **Screenshots are how a visual claim gets checked.** A throwaway spec under `e2e/` that seeds a
  board, switches theme and writes PNGs is worth writing again whenever this area changes — it is what
  caught the unreadable chip. Do not commit it. **Wait after switching theme before you shoot**:
  `Column` carries `transition-colors`, so a column's well animates to the new palette while the
  cards and the page ground switch instantly. A shot taken straight after the click catches every
  well one theme behind, which looks exactly like a token that failed to apply — and telling those
  two apart costs far more than the half-second the wait costs. **Every theme on one page works
  too**, because each palette block is an attribute selector rather than `:root` alone and `@theme
  inline` resolves at the element: the genre workshop rendered the real `CardFace` under eight
  `data-theme` wrappers from a Vite entry in the gitignored `frontend/workshop.local/` (`*.local`).
  **The wrapper needs `bg-sunken text-fg`**, which `BoardPage`'s `<main>` carries. Without them the
  text colour resolves at `<body>`, outside the theme, and the first shots had black titles on dark
  cards. Comparing a build with its picked prototype has traps of its own: **Checking a build
  against its prototype**, below.
- **A new theme has four lists to join, and there used to be a fifth that failed silently.**
  `THEMES` in `src/theme/theme.ts` is what the menu reads; the pre-paint script in `index.html`
  carries its own literal copy and stamps *nothing* for a name outside it — deliberately, since that
  is also how an unknown stored value falls back to the system palette. So a theme missing from that
  copy is offered, chosen, stored, and then repainted after the bundle mounts on every load: the
  flash the script exists to prevent, on the one theme nobody would test for it. `theme.test.ts`
  reads `index.html` and holds it, as `index.css.test.ts` holds the palette block. **That copy
  carries each theme's ground too**, for the bar above the page, so a new theme's entry there
  needs its `--sunken` as well. Leaving it out fails *gives the bar above the page each theme's
  ground*. **The fourth is a manifest of its own** in `public/`, `manifest-<name>.webmanifest`,
  for the installed app's bar at the bottom, which is System's in everything but `theme_color`.
  Leaving it out fails *gives the installed app's bar at the bottom each theme's ground*, and one
  left behind by a theme that is gone fails *is the only kind of manifest in public/*.

  **The fifth was `PALETTES` in `index.css.test.ts`, and nothing checked it against the menu.** A
  theme left out of that hand-kept list arrived with *no contrast assertions at all* — on precisely
  the measurements a brand-new palette is likeliest to get wrong — and the suite stayed green saying
  so. It is derived from `THEMES` now, the way `BOARD_STATUSES` is derived from `COLUMNS`. Proved by
  reintroducing the fault: with an unreadable `--muted`, the derived list gives three failures where
  the hand-written one left eighty-five tests passing.
- **A theme of your own's values sit inline on the root, and outrank every theme's block.** So
  choosing any theme, System included, takes every custom property and `color-scheme` off the
  root's inline style first (`takeOffMine` in `theme.ts`, run by `applyTheme` and `applyMine`
  alike), or one left behind would paint over the theme chosen next, with no error. Nothing else in
  the app writes the root's inline style; **anything that ever sets a `--*` there will lose it the
  next time a theme is chosen**. `theme.test.ts` wears a theme of your own and chooses Ember and
  System after it, and `theme.spec.ts` does the same in a browser and finds Ember's card.
- **The pre-paint script reads a second key, and reads it as the bundle does.** It stamps a theme of
  your own from `hobbytracker.theme.mine` as the bundle's `readMine` keeps it, by the same two rules:
  a record that is not JSON, or made from a theme that is gone, falls back to System; and a value
  that is not `#rrggbb`, `transparent` or the scrim's and the shadow's own shape is skipped, so the
  base's block answers for it, since an inline value that is not a colour paints nothing where it
  is used. The script cannot import the rules, so `theme.test.ts` runs it for real in jsdom beside
  `readMine` on one record with every kind of value either must refuse, and holds what the script
  stamps to what the reader keeps; and `theme.spec.ts` blocks the bundle and finds the values and
  the bar already on the page.
- **Vitest hands a test an empty string for every stylesheet it imports, `?raw` included.** Its
  `vitest:css-disable` plugin matches `.css` followed by any query, and the import is simply `''`,
  so a test that looks for something in the text finds nothing and can pass for it. `palettes.ts`
  refuses a block it cannot find, loudly, which is how it surfaced; `test.css.include` in
  `vite.config.ts` names `index.css?raw` alone, so the panel's tests read the real stylesheet and
  nothing else changes. A production build and the dev server never had the problem.

### A theme's colour lives in its ground, not its ink

Two attempts were spent learning this, so it is worth stating flat. **A light theme's ground cannot
be deep by definition, so a colour on paper can only ever be an accent — which is a different thing
from a themed app.** The first red theme built was blush paper with deep red ink; it passed every
assertion and read as Shelf Light with a red accent, because that is all it could ever have been.

The arithmetic underneath is worth keeping too, since it will hold for any hue. **The reds that
clear 4.5:1 on paper and the reds that clear it on a near-black do not overlap at all** — the
crossover is around `#d32f2f`, which manages 4.90:1 on Shelf Light and 3.48:1 on Ember. So "the
same red, lighter" is not available; a light theme and a dark theme wearing one colour are wearing
two different values of it.

The corollary that decided Blood Red: **a dark or mid ground can be the colour, and it costs the
genre stripes almost nothing.** Measured, against an oxblood `#2a1416`, all eleven land within 0.01
of their Ember numbers. Deepening a *light* ground is what actually costs them — on rose paper
Puzzle falls to 1.63 and Adventure to 1.74. The objection recorded against a red-tinted **Ember** was
perceptual hue shift, which is a real thing and a different claim from legibility; keep the two
apart. The values and the rest of the reasoning sit beside the palette in `index.css`.

### A fixed chip and a mid-tone theme cannot both clear 3:1

Worth writing down because it looks like a colour that was picked badly and is not — it is arithmetic,
and it will come back for any future theme in that register.

The HowLongToBeat chip is one fill on every theme. Carrying white text caps its luminance at 0.177,
and 3:1 from there needs a ground **above 0.630 or below 0.026**. Everything between is unreachable,
for any blue, light or dark. Dusk's ground is **0.058** — squarely in the gap, because that is what a
mid-tone theme *is*. Blood Red's is **0.0414**, in the same gap, and reads 2.48:1. Every other
theme manages 3.6–4.6:1, because every other theme is paper or near-black.

**Two themes now pay this, which is the point of not asserting it per theme.** When it was Dusk
alone it looked like one theme's misfortune; it is the register's price, and any future theme
between 0.026 and 0.630 will pay it too. What a mid-tone buys in exchange is a ground that is
neither a white page nor a black screen, which is the whole reason both of them exist.

`index.css.test.ts` therefore asserts the chip against the **lightest and darkest** grounds in the app
rather than against each theme in turn. Per-theme would have quietly encoded "this app may not have a
mid-tone theme", which is a rule nobody agreed to; the extremes still catch a fill drifting towards
either end, which is the failure that was actually worth catching. The chip's own label reads 4.63:1
on it regardless, and on Dusk it separates by saturation as much as by brightness.

### The board at every width

Between 768px and 1600px the cards were once squished and the cover art read as a thin sliver —
**two defects stacked, each hiding the other**.

**The cover was being stretched, not merely drawn small.** `CARD_CLASS` is a flex row with no
`items-*`, so the default `align-items: stretch` took the cover's height — an `aspect-ratio` only
decides a height when the height is free, and stretch takes it — and `object-cover` then cropped a
vertical strip out of a portrait: 40×95 at 768px, for a box asking to be 5:7. `items-start` is the
whole fix; the genre stripe is unaffected because it asks for the full height itself with
`self-stretch`. **And the size ladder had no rung where one was needed**: everything from a phone
to a 1279px laptop shared one 40px cover, while four columns started at 768, leaving each one 168px
and about 32px of title. So the board turns every column across at **1280** — four then, five since
On Hold — and the cover and the title size themselves in **`cqi` against the card**.

**Five across at 1280 was chosen by eye, from screenshots.** A column is 234px at 1280 (296px with
four), 266px at 1440 and 355px at 1920, and *Hollow Knight: Silksong* wraps to three lines, two,
and one. Tight at 1280 and accepted there, because anybody who finds it tight can take a column off
in Settings and have the four-across board back exactly. **The tracks follow how many columns are
drawn**, not how many exist: `board/grid.ts` maps the count to whole class names —
`xl:grid-cols-${n}` would generate nothing, the interpolated-class trap — and fewer than four simply
fill the width, which the cover's own `clamp(…, 5rem)` keeps from turning into a bigger box rather
than more room for the title.

- **`@container` is on `CARD_CLASS`, not on `Column`.** That class is what the drag preview wears, and
  the preview renders outside every column — a container on the column would shrink a card at the
  moment it was picked up. Same reasoning that puts the genre stripe inside `CardFace`.
- **`--card-pad` and `--card-gap` deliberately did not join them.** Container query units resolve
  against the nearest *ancestor* container, never the element's own, so a `cqi` in the card's own
  padding would quietly measure the viewport — and it would be circular even if it worked, since `cqi`
  reads the content box and the padding is what decides it.
- **The e2e suite had no viewport.** It was inheriting Chromium's 1280×720 — exactly the four-column
  breakpoint, and one scrollbar pixel from laying the board out as two. Pinned at 1440×900 in
  `playwright.config.ts`; `e2e/layout.spec.ts` overrides it per describe block.
- **`e2e/layout.spec.ts` is the only layer that can check any of this**, since jsdom has no box model.
  The cover carries a `data-cover` hook because an `<img alt="">` has no role — the same reason
  `data-genre-stripe` exists — and the stub omits covers on purpose, so what the spec measures is the
  placeholder, which wears the same classes and had the same bug.
- **Left alone: at 1280 and 1440 a header's sort control wraps under its heading.** Every header
  carries the collapse arrow, 28px with its gap, and *Select*, and Backlog's *Pick* too, so the
  sort control goes to a second row in every column, which lines the five columns' first cards up.
  Taken with the picks; see **Collapsing a column** and **Moving several cards at once**.

**The release calendar is two of the board's tracks wide.** A card answers "what is this" and
wants the room; a calendar row answers "how far off is it" on one line, and at the board's full
width the date ends up a foot from the name it belongs to.

**It is laid out on the board's own grid rather than computed.** `ComingSoon` is handed the count
the board is drawing, sits in a grid built from the same `boardTracks(count)` and `BOARD_GAP` as
the columns, and spans two tracks with `md:col-span-2` — so it lands on the grid line by
construction, at every count and every width. A width worked out from four tracks, which it once
was, went wrong the day On Hold made five, and a column taken off in Settings would make it wrong
again.

- **Nothing spans below `md`**, where the grid is one track and spanning two would invent a second;
  nor on a board showing one column, for the same reason at every width.
- **The month keeps the same two tracks**, so pressing its switch never widens the section.
  `layout.spec.ts` measures the month's right edge against Playing's too, with five columns and with
  four.
- **`layout.spec.ts` measures the agenda's right edge against the Playing column's**, with nothing
  taken off and with On Hold taken off. Handing the calendar the unfiltered count — five tracks under
  a four-column board — puts it off the line, and that case goes red; this is what says the two grids
  agree rather than a section quietly sliding off one.

Also there and also unmeasurable in jsdom: **the space above a month heading**, which was nought.
`first:mt-0` was on the heading rather than on the group it heads, and a heading is always the first
child of its own group — so the class meant to spare the first heading spared every one, and a month
began flush against the last row of the month before. The margin belongs to the group. The spec
compares it against the space *inside* a group rather than against a number, because what was wrong
is the ranking: a month break has to read as bigger than a row break.

### On a phone

**Below 768px the board shows one column at a time, and a switcher above it chooses which.**
Before, every column stacked into one long page, Completed three screens down. Of the layouts
rendered at 390×844, a segmented switcher pinned to the top was the one whose five names and counts
all fit, that looked unlike the hobby nav, and that stayed in reach while a long column scrolled.

**Its values are the render's.** A rounded well with `p-1` and `gap-1` holds one segment per
column drawn, each a name at 11px over its count in `text-sm` semibold. The current segment is
raised exactly as a card is, `bg-surface shadow-card`, and the rest are `text-muted`. The bar is
`sticky top-0` and runs edge to edge with `-mx-4 px-4`, so a card scrolling up under it is hidden
rather than glimpsed through the gutter. All of that is `board/ColumnSwitcher.tsx`.

- **A radio group, for the settings menu's reason**: a closed set where exactly one is current.
  The markup puts a space between the name and the count, once thought to be what makes the
  accessible name "Backlog 4" rather than "Backlog4". **It is not**: with the space taken out, every
  phone spec in `board.spec.ts` and `layout.spec.ts` still found each segment as "Backlog 4". The
  name and the count are flex items, which are block-level, and an accessible name keeps
  block-level children apart whatever the markup says. The space is harmless and stays. **jsdom
  cannot tell a name run together from one kept apart**: it puts a space between child elements
  either way, so a check of an accessible name's spacing belongs in Playwright.
- **The column under it does not repeat its own name.** Its heading goes `sr-only` (the
  `namedAbove` prop), so the region keeps its name for a screen reader and the switcher says it
  once on screen. Its sort control stays.
- **No column is collapsed on a phone**, Dropped included. Choosing one in the switcher is already
  asking to see it, so there is no arrow and what is stored side by side does not apply.
- **Nothing to switch with only Backlog drawn**, so there is no switcher then.
- **Stacking: z-15 at rest, z-50 while a card is carried.** At rest it sits over a card's open
  menu (z-10) and under the drawer (z-20). While a card is being carried it lifts over the card
  too, because the drag overlay would otherwise cover the segment under the finger just as it
  lights up. The overlay was set to z-40 for that, down from dnd-kit's default of 999. The card
  slides under the bar, which reads as it going into the column it names.

**Choosing a column from deep in another scrolls to the new column's start.** Otherwise it would
open at the same depth, scrolled past its own beginning. Instant, as a tab switch is, and only
while the bar is pinned. Where the bar would sit unpinned is read from a mark just before it,
since a sticky element reports the top of the screen.

**React has to know it is a phone, not only CSS.** `SIDE_BY_SIDE` in `board/grid.ts` is
`(min-width: 48rem)`, read through `lib/useMediaQuery.ts`. A column that is not shown is not
mounted, rather than hidden, because a `display: none` column is still a drop target: dnd-kit
measures it as an empty box in the page's top-left corner, and with `closestCorners` at phone
geometry a card carried up to just under the switcher ranked that empty box first, 254.9 to the
308 of its own place.
A hidden column would take the drop. The number is the one place CSS and React could disagree,
and `grid.test.ts` reads it out of Tailwind's own `--breakpoint-md`, with the app's stylesheet
winning if it names one.

- **jsdom has no `matchMedia`**, so `useMediaQuery` answers a fallback there, and the board's is
  side by side. Every component test written before this one still sees the board it was written
  against. A test of phone behaviour must say so with `windowOfWidth(390)` from
  `src/test/media.ts`. Without that it is quietly a desktop test that passes for the wrong
  reason.
- **Discover takes the same gutter**, 16px on a phone, so the header does not step 8px sideways
  between the two pages.
- **Discover's list tabs wrap to three rows on a phone**, the fifth alone on the third, taken with
  From your ratings' pick; nothing scrolls. The tile's reason runs to three lines at most. See
  **From your ratings** in `docs/games-igdb.md`.
- **The hobby nav still scrolls sideways at 390px** and cuts *Books Soon* mid-word, as its own
  comment says it should rather than wrapping. Left alone.

`layout.spec.ts` measures this at 390px: one column region, five segments each on the screen
with its name on one line, and a 16px gutter on the board and on Discover's wall. The gestures
are `board.spec.ts`'s, in its *on a phone* block. What happens when a card is carried onto a
segment is in `docs/board.md`, under **A finger on a card**.

### Hours in the column headers

**A muted line of its own under the heading, and on a phone beside the sort control**, where the
switcher left the heading `sr-only`. Beside the count, the hours pushed every sort control onto a
second line and left no room to say which number was yours; under the heading they leave the
heading's row as it was, with room for words: *to beat*, *played*, how many titles have no
estimate. What the line says and how it is added up is `docs/board.md`'s.

- **`text-xs text-muted tabular-nums`.** `index.css.test.ts` holds `muted` at 4.5:1 on `well`
  on every theme. Dropped's well is `opacity-70`, and its line fades with its heading.
- **Whole hours with the thousands marked, and a tenth under ten**: `totalHours` in
  `lib/hours.ts`. A card's two places are right for one title and wrong for seventeen.
- **The tilde marks an estimate and your own hours carry none**, as on a card and in the drawer.
  That is what tells the two sides of Completed's comparison apart.
- **Each line reads aloud in words**, as a card's length badge does: each piece that does not read
  as it prints carries `role="img"` and an `aria-label` — each piece rather than the whole line,
  since a count in it is a button, which no image can hold. It stays out of the `<h2>`, which names
  the column's region. Completed's says *You played 21 hours*, not *21 hours played*: the drawer's
  input is labelled *Hours played*, and Playwright's `getByLabel` matches an `aria-label` by
  substring, so `journal.spec.ts` found the header behind the drawer instead of the input the
  moment the board compared anything.

### The titles a header leaves out

**On your board a count in the line is a button in the accent, the user's pick over a dotted
underline, opening a list of covers and names under the whole header**, at the column's width: a
cover and a name a row, no heading. Anchored to the count instead, the list ran past its column
into the next. What it does is `docs/board.md`'s, under **The titles a header's count leaves out**.

- **The count is `text-accent hover:underline`**, the colour words wear elsewhere when they open a
  journal, as a search result's name does. On Ember that is red. The rest of the line stays
  `text-muted`, and a share's counts stay that, as words.
- **The list is the card menu's panel at the header's width**, `absolute inset-x-0 top-full z-10
  mt-1`, the header `relative` for it. A row is a `h-8 w-6` cover with `alt=""` beside the name,
  clamped to two lines, and a `bg-hover` box where a title has no cover.
- **z-10, not the prototype's z-20**, which is the drawer's layer: z-10 is a card's open menu's,
  so the list goes under the phone's pinned switcher (z-15) when the page scrolls, as a card does.
  A card is not a stacking context of its own (**A card's corner** in `docs/board.md`), and the
  list clears the cards under it at z-10.
- **In Dropped the list fades with its column**, at the well's 70%, as a card's `⋯` menu there
  always has: the opacity is on the section, and nothing inside it can escape it.
- **The keyboard is on the first title once a list opens.** After a press of the pointer the
  browser draws no ring for it (`:focus-visible` is false), so the open list looks as rendered.

### Collapsing a column

**An arrow before each column's heading, side by side, and a collapsed column is its header with no
cards.** What it does is `docs/board.md`'s, under **Collapsing a column**.

- **A collapsed column is Dropped's shape**: the header, its count, the hours and Completed's
  comparison, and the sort control, no cards, in the same track. A narrow strip with the name on
  its side had no room for the hours or the sort control and pulled the calendar off Playing's
  line.
- **The arrow sits before the heading**, on the heading's row whatever wraps, at the same spot in
  every column. Every place for it costs the same 28px, so the place was decided by where the arrow
  ends up when a row wraps; see **The board at every width**.
- **It is the journal's chevron, the app's one arrow**: `board/CollapseArrow.tsx`, a `size-5`
  button with the hover fill of the journal heading's column control, holding `lib/Chevron.tsx`
  turned `-rotate-90` to point right when collapsed. The columns and the calendar both draw it, and
  the journal's control draws the chevron, so there is one arrow.
- **The calendar folds by the same arrow before its heading**, in place of the word *Hide* at the
  far right.
- **In Dropped the arrow fades with its column**, at the well's 70%, as everything in it does.

### A column's Load more

**The line *Showing 100 of N*, centred, over Discover's *Load more*.** It is the one foot that says
how many are left when the heading is far up the page, and it changes nothing that was there. What
it does is `docs/board.md`'s, under **A column past a page**.

- **The button is Discover's word for word, at its own width at every width**, centred, never the
  column's width. **Once the last page is in, nothing**: the button goes, and the column ends as
  every column ends.
- **The foot is `mt-cardgap flex flex-col items-center gap-2`** under the cards, so twice the gap
  between cards sits above it and it never reads as another card.
- ***Loading…*, disabled, while a page comes**, as Discover's does. A page that fails puts the
  API's words in red over the button, `text-center text-sm text-danger`. The column's top line
  keeps only a first page's failure.
- **No button while a column is collapsed.** A share's foot is the same line and button.

### The calendar's month

**A month on the agenda's two tracks, covers alone, and on a phone a grid of marks.** What it does
is `docs/games-igdb.md`'s, under **A month at a time**. Every pick was the recommendation:

- **The switch is the journal's *Day \| Year* form at the heading row's end**, `lib/SmallSwitch.tsx`
  lifted out of `journal/DateField.tsx` unchanged, at `ml-auto`, so the row keeps its height. It
  goes with the well: a folded calendar draws none.
- **Two tracks, covers only**, never the whole board's width, which would widen the section when
  the switch is pressed. **A full day wraps its third cover** rather than shrinking all three.
- **A cancelled title says *Cancelled* in the agenda's red under its cover**, and in its name.
- **Today's square wears the accent at 25% behind its number**, the mark a found word wears.
- **As many rows as the month needs**, never six always.
- **On a phone a mark per title, and a press on a day lists its titles under the grid**, as the
  agenda's rows, headed by the day in words, *Fri Jan 15*, or *Fri 15 Jan* with dates day first.
  A mark is `size-1.5 rounded-full`, `bg-accent`, or `bg-danger` for a cancelled title; a day
  pressed open is ringed `ring-2 ring-inset ring-accent`.
- **The month's top row** is its name and two buttons holding the app's one chevron turned
  `rotate-90` and `-rotate-90`, named *Show December 2026* and *Show February 2027*, at 40% and
  taking no pointer at the ends of the range. A press that reaches an end hands the keyboard to the
  other arrow, since a dimmed button cannot hold it.
- **The grid is `grid-cols-7 gap-px` on `bg-line-soft`**, so the 1px lines are the gap; a day is
  `bg-surface`, another month's day `bg-well` and empty.
- **A day's number is a flex item**, `leading-4`: as an inline block alone it took the page's 24px
  line box, and a day holding a cover stood 5px taller than an empty one.
- **A cover is the Stats page's**, two across, with the accent's ring under the pointer and the
  keyboard. **Its wrapper is `relative`**, though nothing in it is placed: a positioned box is
  painted after the boxes in flow, so a cover's shadow lies over the next week's days, as the
  prototype drew it, rather than under their ground. Dropped as doing nothing, it cost 3,259
  pixels against the prototype.
- **The strip over the grid and the list under it are the agenda's own rows**,
  `board/UpcomingRows.tsx`.

### How long will it take me?

**A link under the four estimates, and a quiz behind it, the user's own idea over the
recommendation**, which was a date under every estimate with the pace asked once. One line at rest,
then two questions with large targets, and the answer as a sentence in the drawer's body size: one
press per game, every time. What it asks and answers is `docs/journal.md`'s.

- **At rest it is a link in the accent**, under the grid; open, a bordered panel with the step
  (*1 of 2*) and *Hide* on top, then the question and its choices.
- **The paces are pills and the play styles are rows.** A pace is a short phrase, so five fit
  across the drawer in two lines; a play style is the words beside its tier and figure, which
  needs a row each. The figure stays in HowLongToBeat's own words — *Main story · 27 h* — so the
  translation is never taken on trust.
- **The span and the day in the answer never break across a line** (`whitespace-nowrap`). What it
  was worked out from sits under it, with *Change*.
- **Every colour is the theme's**, and the three the text is set in — `fg`, `muted` and `accent` —
  are the ones `index.css.test.ts` already holds at 4.5:1 on `surface`, on every theme. The chips
  above keep HowLongToBeat's blue.
- **On a phone the drawer is the whole screen**, and the panel takes its width.

### Stats

**A dashboard: the headline numbers once, in four tiles across the top, and the detail under them
in panels**, two across, where one centred sheet read down was nearly twice as tall. Every pick was
the recommendation. What the numbers mean is `docs/stats.md`'s.

- **Completion is a bar**: finished in the accent, still going a lighter step of it, dropped apart,
  with a legend in words.
- **Finished each month is covers, a stack per month**, every one of them (**Every cover**, below).
- **Against HowLongToBeat, a bar per game either side of the estimate**, sorted, six of each end in
  a busy year.
- **Ratings, a column per whole point**, 1 to 10: one bar in three bands would put an 8.0 and a 9.5
  together.
- **The backlog oldest first**, six and then *Show all*.
- **No age on Backlog cards, not now**: a line under every card grew a 14-card column by a tenth.
- **The way in is "Stats for 2026 →" on the board's year row.**

The look:

- **Tiles are paper and panels are wells.** A tile is `bg-surface shadow-card`, raised as a card is,
  and a panel is `bg-well`, the board's column. Four tiles across from 1280px, two from 640, and
  one a row on a phone, where they stack above the panels.
- **One colour per chart, and the accent.** The comparison's bars are all the accent, because the
  side a bar is on already says which way it went and its label says it in words. The ratings'
  columns are the exception, coloured as a card's rating at that point is — `ratingFill` in
  `lib/rating.ts`, beside `ratingTone` and on the same boundaries.
- **Still going is `bg-accent/30`**, a lighter step of finished's colour, because it is on its way
  there; dropped is `bg-dropped`, the Dropped column's own.
- **The months still to come are not dimmed**, which the renders showed with an opacity. A month's
  label is `text-muted`, held at 4.5:1 on every theme by `index.css.test.ts`, and an opacity takes
  it under — the hobby nav's reason, under **The hobby nav**. They are simply empty, and a phone
  leaves them off.
- **On a phone the months are rows**, the label and then the covers in a line, from the same list
  that is twelve stacks across a wider screen. The comparison's titles take 9rem and its bars the
  rest, so a long name is cut rather than the chart.
- **The hours behind each bar show on hover and on keyboard focus**, in a small label above the row
  in `bg-fg` and `text-sunken` — the page's own ink and ground swapped, so it reads on every theme.

**Every cover.** A month's stack once stopped at six and a "+N", and since a stack starts at the
bottom with the month's first finish, the cap hid the newest. **No cap, and nowhere with names**:
a cover's name stays its tooltip, and both were the recommendation. Seven covers take the height
six and a "+1" took, because the tile took the slot the seventh fills. **Each cover in the busiest
month adds 60px at 1440**, and nothing stops it growing; nothing in the user's history comes near.
**Under All years, a row per year at every width**, its covers the phone's `w-8` (**A game finished
long ago**, below).

**The titles behind a rating.** A rated column opens the finishes rated there, on your page only.
What it does is `docs/stats.md`'s, under **The finishes behind a rating**.

- **The whole column is pressed**, and **its count in the accent says it opens**: muted counts say
  nothing on a phone, which has no hover.
- **The open column is a tab**: its number `font-semibold text-accent` with a 2px `bg-accent` rule
  under it, the hobby nav's own mark for the one chosen. The rule sits under the number, not on
  the baseline under the bar, where on a phone it was the bar's own width and read as its foot.
- **No tint marks the open column, because none can be both seen and read.** Against the well in
  all eight themes, `hover` is invisible on the light themes; `line` and the accent at 15% take the
  muted counts under 4.5:1 on several themes; the accent at 10% keeps them readable and stands
  barely off the well.
- **The list opens in the panel, two across from `sm`**, never over the page.
- **A row is a cover, a name and the exact rating, the user's pick over a cover and a name**: the
  row of a header's list, with `★ 8.5` at its end in `ratingTone`'s colour. Its cost is at 1024, the
  narrowest the panel is beside its neighbour, where two across a long name takes two lines and a
  few are cut short by the two-line clamp.
- **The columns meet.** Each is `flex-1` with `px-0.5` inside it rather than `gap-1` between, so a
  column's button has no gap. A share's columns are the same shapes as `div`s, with their counts
  muted.
- **On Ember the counts and the tab are `#f2545b`**, beside a low rating's `#ff6b6b`: nearly the red
  of a bar under 6, a cost taken on Ember before.

**A finish's journal.** On your page a cover and a row in a rating's list open that game's journal.
What it does is `docs/stats.md`'s, under **The journal from the page**. All three picks were the
recommendation:

- **A cover says it opens by a ring in the accent under the pointer**, `hover:outline-2
  hover:outline-offset-2 hover:outline-accent`, the same ring `focus-visible` draws, which is the
  page's own. Never a lift under the pointer: nothing else in the app moves there.
- **A cover's button is `block cursor-pointer rounded`, since Tailwind v4 no longer gives a button
  the pointer**, and takes a stack's width from `sm` as the cover does.
- **A row in a rating's list is a button whole, its name `text-accent`**, with the row's
  `hover:bg-hover`, keeping its height: the button is the `li`'s only child, with the row's old
  classes. Its keyboard ring is the browser's.
- **A cover on a phone stays 32×45px**, so October 2026's seven stay on one line.
- **On Ember a name is `#f2545b`**, the red the counts and the tab above it already wear there.

### Sharing a board

**A Sharing group in Settings opens a dialog, and a share is the board under a banner.** What a
share is and why it is safe are `docs/auth.md`'s.

- **The top of a share is a banner, the user's pick over the recommended heading**: *A board shared
  from HobbyTracker. It's read-only.* and *Make your own →*.
- ***Make your own →* and the dead link's *Make your own board* are there only while somebody new
  could make one**, since with sign-up closed each leads to a page that turns them away. Nor until
  that is known: a link that comes is better than one taken back. The sentence stands alone then.
- **The owner's name heads the board under the banner, once**: *Jimmy Dao's games* with it ticked,
  *Games* without. In the banner too, it read twice.
- **One row in a Sharing group, *Share this board…*, opening a dialog.** Kept open in the panel,
  the boxes made a second Columns list under the panel's own.
- **Stopping asks first**, *Stop sharing? The link stops working for everyone who has it.*, in the
  delete tint and in the footer's place.
- **The hand-made order on a share is *Board order***, with the sort control kept.
- **A link that opens nothing gets one card for unknown and stopped alike**, *This link doesn't
  open a board*; **a share that cannot be reached, the same card saying so**, *This board didn't
  load*, with *Try again*.
- **The credits are at a share's foot**, because a visitor has no Settings: *Shared from
  HobbyTracker. Game data from IGDB, and estimates from HowLongToBeat.* in `text-[11px] text-muted`
  under a `line-soft` rule.
- **A write that fails says so on the spreadsheet row's failure line**, naming what failed, and a
  box springs back; **while a write works**, *Making the link…* and *Stopping…*.

**A share addresses nobody.** Eleven phrases on the board and the Stats page are written to the
owner — *My order*, *of the 8 games you started*, *You and HowLongToBeat*, *Back to your board* and
the rest — and the twelfth was the note under the Stats page's backlog. A share uses one set of
words whether the name is on it or not: *Board order*, *of the 8 games started*, *Hours against
HowLongToBeat*, *Back to the board*. Each phrase is a `Voiced` pair in `lib/voice.ts`'s sense, both
forms side by side where the phrase is written, so a pair missing one is a type error, and a page
takes its voice and hands it down rather than each component asking where it is. The whole list is
in #9 of the archive.

**When a page is shown to somebody other than its owner, check every word for *you*, *your* and
*my*.** The renders found most of these, and the tests hold the rest: a share's board and its Stats
page are each read whole for *you*, *your*, *yours* and *my*, accessible labels included.

- **The dialog is the journal's shape at the spreadsheet row's scale**, 448px across and high on
  the screen over the journal's scrim, with its keyboard, `lib/useModalPanel.ts`: the frame every
  small dialog since has worn. The boxes are the Columns group's checkboxes, Columns on the left
  and the rest on the right, with *Backlog, always* where Backlog's box would be and the display
  name printed under *My name*. The address is shown whole, scheme included, which is exactly what
  Copy copies; Copy reads *✓ Copied* for two seconds.
- **Stopping wears `ConfirmDelete`'s fill**, `bg-danger text-danger-fg font-semibold`, on the
  account warning's `bg-danger/10`, with Cancel on `bg-surface`, for the account warning's reason:
  on the dark themes a bordered button on the tint reads as plain text.
- **A failure line is `text-xs text-danger` with `role="alert"`, on the dialog's surface** above
  the footer, never inside the tint, where `danger` measures 4.24:1 on Dusk. `danger` on `surface`
  is held at 4.5:1 on every theme.
- **The banner is a strip of `well`** with a `line-soft` rule under it, edge to edge but with its
  words on the board's own edges, and outside `<main>`, so it is the page's banner landmark. Its
  sentence is `text-muted`, held on `well` already, and *Make your own →* is the first accent ink
  on that ground, held since by `index.css.test.ts` beside accent on `sunken`, the year row's link.
- **The dead link's card and the unreachable one are the card the sign-in page had before its
  pictures**, alone on the page's ground, with a bordered way on where the sign-in card has its
  providers: *Make your own board* leads to the sign-in page, so the app is one press away, and
  *Try again* belongs alone, since that link may be fine.

### Your data

**A group in Settings across the foot of the dialog, the user's pick over under *Every board*:
*Download a spreadsheet* where the board has one, then *Delete my account…*,** side by side from
768px and one under the other on a phone. What the file holds is `docs/export.md`'s; the delete
row is under **Deleting your account**.

- **A row, not a bordered button**: the same row and hover as every other entry, so plain rows do
  things and the tinted one deletes, as in a card's `⋯` menu. A bordered button would be a third
  button style in one small group, and the file's own name, cut at the panel's width, lost the
  date, the only part that changes.
- **While it works** the row reads *Preparing…* in `text-muted`, takes `cursor-wait` and loses its
  hover. It is held by `aria-disabled` rather than `disabled`, which keeps the keyboard on it; see
  `docs/export.md`.
- **If it fails** the line under the row becomes `text-danger`: *Couldn't make the spreadsheet. Try
  again.* `index.css.test.ts` holds `danger` and `muted` at 4.5:1 on `surface`, the panel's ground,
  on every theme.
- **The group is on every board**, because an account is every board's. The spreadsheet's row is
  only where the board's hobby has an `export` block, so on the other boards the group holds the
  delete alone.

### Deleting your account

**The tinted row opens into the warning: its own name as a heading, then what deleting takes, a
word to type and a filled button.** Every pick was the recommendation. What it deletes, and how, is
`docs/auth.md`'s.

- **Type *delete*, then press a filled button**, where every other delete in the app is two
  presses.
- **The backups are said**, under the warning.
- **Afterwards the sign-in card says *Account deleted* as its heading.**
- **The warning is tinted**: the row keeps its name and its tint and opens into the warning, where
  a plain one left the filled button and a bold line the only signs of danger.
- **The counts are a sentence, in each hobby's word**: *36 games, 9 films, 4 shows, 2 anime and 41
  notes*.
- **The account is named by its sign-in**: *the account you signed in to with Google*.

The look:

- **The box is the danger tint, `bg-danger/10`, and the button ConfirmDelete's fill**, at half
  opacity until the field says delete. The field is the note box's.
- **Cancel sits on `bg-surface`.** On the dark themes the tint and `--line` are nearly one colour,
  and a bordered button on the tint read as plain text.
- **Nothing in it wears the accent**, so on Ember, whose accent is red as well, the red of a link
  never sits beside the delete.
- **The failure line sits under the tint, not inside it.** The tint is a ground no token names, so
  the contrast was measured rather than argued: `danger` on `bg-danger/10` is **4.24:1 on Dusk**,
  under the 4.5 this app holds text to, where the panel's own ground gives it 5.05. So *Couldn’t
  delete your account. Try again.* is the spreadsheet's failure line, under the box. The text that
  stays on the tint is `fg` and `muted`, and muted is thin there, 4.58:1 on Dusk.
  `index.css.test.ts` holds both on the tint for every theme, mixing the colours in encoded sRGB as
  a browser composites them; a Dusk muted of `#b4bfcc`, which still clears the panel at 5.22, turns
  that case red.
- **A number never wraps away from its word.** Each number and its word are joined by a
  non-breaking space, written ` ` in `account/warning.ts` rather than as the character itself,
  which nobody reading the source can see.
- **It says *Sign-up is closed, so you couldn't start another.* while that is so**, over the line
  about the backups and read out with the rest of the warning, for somebody who means to clear
  everything and begin again. Nothing while it is open or not yet known.
- **It scrolls itself into view, three times.** Opening the warning scrolls its nearest edge into
  view, with `scroll-mb-4` leaving 16px under the buttons. **It scrolls again when the counts
  arrive**, because they add two lines to the sentence after the first scroll has happened, which put
  the buttons back under the fold. The first version of the test missed it: its account was empty,
  and an empty account's sentence is about as long as the one without numbers. `account.spec.ts`
  seeds two boards and holds both buttons wholly on screen once the counts are in. **And again when
  the line about sign-up does**, an answer in its own time. That one shows only in a window near 800
  tall, since at 900 the panel fits with the line in it, so its case is at 800 and asks for the whole
  warning on screen rather than one button.
- **The sign-in card's heading takes the keyboard**, so it is `focus:outline-none`: the page puts
  focus there, and a ring round a heading nobody tabbed to reads as a fault.
- **Its sentence promises a new account only while one could be made**: *Signing in again starts a
  new, empty account*, or *Sign-up is closed for now, so signing in again won't start a new
  account*, and neither until it is known. Both providers stay under it either way, since the account
  deleted may be the one at the other.

### Searching your notes

**A *Titles \| Notes* switch beside the box**, the column switcher's segments in small; **a card per
title with its cover**, three across at 1440; **the accent at 25% behind a word found, the user's
pick over bold**; and **a 2px bar of the accent beside the note the journal opens at**. What each
does, and why, is in `docs/games-igdb.md` and `docs/journal.md`.

- **The drop tint was tried first and cannot mark text.** `--drop` is the colour a column takes
  under a held card, and the obvious highlighter. It sits 1.02:1 off the card's `surface` on Dusk
  and on Blood Red, and on Dusk the marked words showed nothing at all. It is a ground meant to be
  read as a whole column changing colour, not as a word.
- **The accent at 25% over `surface`**: `fg` on it measures 5.48:1 on Dusk at the lowest and 12.0
  on Frost at the highest, and the tint stands 1.41:1 off the card on Ember at the faintest and
  1.72 on Console. `index.css.test.ts` holds both on every theme, the second at 1.4, and **reads
  the token and the opacity out of `MATCH_MARK` itself**, so the ground measured is the one
  painted: a mark changed to `bg-drop` or to a fainter accent goes red there.
- **On Ember that is red behind text**, which Ember otherwise never has. It is the one place it
  does, picked with that written beside the option in bold. Gold on Blood Red.
- **The note's bar is the accent as a mark**, beside the text rather than behind it, so on Ember
  the red stays where the app is speaking. A tinted note was the alternative, and its muted date
  measured 4.52:1 on Dusk.

### What should I play next?

**A dialog over the board: two rows of chips, a count, then a wheel of covers or three rows.**
Opened by a die and *Pick* in Backlog's header, the user's pick; the rest were the recommendation.
What it does is `docs/board.md`'s.

- **Covers on the wheel**, up to eight: slices in each title's genre colour made a backlog of RPGs
  one green wheel.
- **A landed spin is a row under the wheel**, which stays where it stopped.
- ***Not this one*** takes the game off the wheel until the panel closes.
- **Suggest three gives rows**, where three covers across wrapped a name to three lines on a phone.
- **Four bands, with *A long haul***, a second row of chips: three put all five estimates in one
  band.

The look:

- **The share dialog's frame, 576 wide**, widened from 448 when the user found it squished and in
  the upper middle. **From 768px it is `my-auto` in a scrolling column**, so it sits in the middle
  while it fits and scrolls as a whole when it does not, and its top rises as the pick's row
  arrives; **on a phone it starts 16px from the top**, since the chips' extra line put it past the
  foot of a 390 × 844 screen. `pick.spec.ts` holds the middle, the one row and the phone's top.
- **The lengths are radios and the genres toggles.** A length chip is **three lines**: the band,
  how many it holds in the board's own word (`titleNoun`, *1 game*, *5 games*), then its range —
  the user's ask, where the count had sat beside the label. Natural widths, since five equal chips
  broke *A few weeks*; all five fit one row at 576. A genre left out is struck through on
  `bg-sunken`: drawn filled, as a chosen length is, chosen and left out looked alike. Their counts
  are the whole backlog's, and the line under them says what is in the draw.
- **The wheel is 400px across from 768px**, where a full wheel's covers are 55px, larger than the
  pick row's 48, **and 300 on a phone**. Slices in `fill-well` and `fill-sunken` by turns, with **a
  `line-soft` hairline between slices**: with an odd number of slices the first and the last share a
  tone, and three slices drawn without it read as one. The card's genre stripe is an arc six units
  wide on the rim, from whole class names in `RIM`. The slice it lands on is outlined in the accent,
  red on Ember and gold on Blood Red, and the pointer is `fill-fg`.
- **It turns for 4 seconds on easeOutCubic**, `cubic-bezier(0.33, 1, 0.68, 1)`. A curve with a
  flatter tail looked stopped about a second before its `transitionend`, and the result arrived
  late.
- **The pick's row is a well**, its name in the accent as a search result on your board wears it,
  with *Start playing* and *Not this one* as small bordered buttons.
- **The header button is a small bordered button with a 14px die**, `HEADER_BUTTON`, which
  *Select* wears too. It is named *Pick*, what it says, so a voice asking for it finds it, and
  described by the question, which is also its tooltip.

### Pictures in notes

Six of the seven picks were the recommendation, and the card's thumbnail was the user's own. What
it does is `docs/journal.md`'s, under **Pictures in notes**.

- **A note's pictures are a collage under its words.** A lone picture is whole, as wide as the
  column and at most 320px tall (`max-h-80`), so a status screen reads at a glance and a photo is
  not cropped. Two or more are 16:9 tiles (`aspect-video`, `object-cover`), two to a row at
  `gap-1.5`, three being one across and two under it. Five staged notes took under half the height
  of every picture whole, and nearly twice that of 72px thumbnails.
- **A waiting picture sits inside the compose box's border, under the words**: 56px squares with a
  20px × in `bg-fg`/`text-surface` at the corner, dimmed while the note is on its way. The border
  belongs to the box rather than the textarea, so the picture is inside it, and it turns the
  accent while anything in the box has the keyboard, which is the box's focus ring. A file held over
  it dashes the border in the accent and lays *Drop to add the picture* over it on `surface/85`.
- **The way in is a picture frame before *Add note***, a 24px bordered icon button named *Add a
  picture* on hover and to a screen reader, picked over the words as a second button. The edit box
  has it before *Save note*.
- **The lightbox is near-black on every theme**, `bg-black/90` with its date and count in
  `text-white/75`, and its ‹ › on `black/50` circles. A picture is looked at on black whatever the
  app is wearing, which is the HowLongToBeat chip's argument for a fixed colour: the thing shown is
  not the app's. It fits the picture to the window and never enlarges one, because a small snip
  only blurs.
- **A card draws its newest note's first picture 28px tall** (`h-7`), before the words at
  `gap-1.5`, from the small copy made when it was sent. **The user's pick over the words *A
  picture***, made knowing the costs: a card whose newest note is only pictures grows 12px, and at
  28px the picture cannot be read. **Held to twice as wide as tall** (`max-w-14`, `object-cover`),
  because a panorama drawn at 28px tall by its own shape would run across the card.

### An estimate that catches up

**A circular arrow between the HowLongToBeat ID box and *View on HowLongToBeat*, and a line under
the row.** What it does is `docs/games-hltb.md`'s, under **The arrow asks again**.

- **A symbol beside the box, on every game, the user's pick** over *Check now* in the line that
  says there is no estimate, which offered nothing on a game with figures.
- ***Last checked Sep 11*, a line under the row, on a game with no figures at rest, the user's
  pick** over every game.
- **While it checks the arrow turns in place and the box dims**, so the link stays where it is.
- **After a check, *Checked just now*, and nothing more**, with no full stop: the drawer's other
  words of the kind, *Saved* and *Moving…*, have none either.

The look:

- **The glyph is a 14px circular arrow of four strokes** on a muted button with the hover fill at
  rest. The hover is off while it checks, so a busy arrow does not light up.
- **Turning is `motion-safe:animate-spin`, and under reduced motion `motion-reduce:opacity-50`**
  instead, both on the glyph and only while it checks. The box dims by its own
  `disabled:opacity-50`.
- **The line is `col-span-2` under the row, in the band's `text-xs text-muted`**, where the pin's
  refusals already go, and the refusal stays under it. On a 390px phone the link wraps under the
  box, as the drawer does anyway.
- **A pin in flight still shows *Checking…*, in the arrow's place.** That is the pin's look as it
  has always shipped; the turning arrow is the check's.

### A game's critics and players

**Two rows under HowLongToBeat's, in the band about the title, on every column.** What finds the
pages and keeps what they say is `docs/games-reviews.md`'s.

- **OpenCritic's words are `85 · Mighty · 91% recommend`**: the top critics rounded, the tier, the
  share who recommend it. **The user's pick over `85 · Mighty`**, knowing it takes two lines in the
  drawer, one in the modal and three on a phone.
- **Steam's are `Very Positive · 94%`**: Steam's word and the share positive, rounded, never the
  count.
- ***View on OpenCritic* and *View on Steam* are links of their own after the words**, new tab and
  `noreferrer`, as HowLongToBeat's row and MAL's say it.
- **An *OpenCritic ID* box on every game**, HowLongToBeat's box one row up, empty where there is no
  id, taking the number or a whole pasted address.
- **No score is *Not out yet* before release and *Too few reviews* after.**
- **Shown and built as drawn**: a verdict on its way is `…` with the link already there; with no key
  on the server OpenCritic's row is its link alone; no Steam page, no Steam row; and Steam's own *No
  user reviews* for a game nobody has reviewed.

The look:

- **The markup is the prototype's, class for class.** Each row is the band's label and a wrapping
  row: the box is HowLongToBeat's box exactly, the placeholder an em dash, dimmed for a pin in
  flight; the words a plain span; and the link underlined. Steam's label is a span, having no
  control to name.
- **On a phone each row stacks its box, its words and its link, the label centred beside them**, as
  HowLongToBeat's row already does.
- **A refused pin's words go under the box across both tracks**, where HowLongToBeat's refusals go.

### Hiding a game from Discover

**An eye struck through on the cover's corner, a plain card where a hidden tile was, and *1 hidden*
by the way back to the board.** What a hide is and where it is applied is `docs/games-igdb.md`'s,
under **Hiding a game**.

- **The control is a mark on the cover's top-right corner, the user's pick** over a button of its
  own beside the add: the corner a board title's chip uses, and a board title offers no hide.
- **It shows under the pointer, or with the keyboard anywhere in the tile, and always on a phone,
  the user's pick** over always.
- **The mark is an eye struck through**, never a cross, which elsewhere in the app closes or
  clears.
- **A tile hidden on this visit is a plain card where the cover was**: *Hidden*, *It won't show up
  on Discover again.*, Undo, and the name under it in grey. A faded cover with Undo across the
  add's row would put the game straight back on a double press.
- **The list is *1 hidden* on the page, by *Back to your board***, opening a dialog: newest first,
  a cover and a name a row, *Show again* on each. A row in Settings would have pushed *Your data*
  below the fold.

The look:

- **The mark wears a board title's chip, in its corner**, muted and the accent under the pointer.
  The eye is drawn (`discover/EyeOff.tsx`), at the add symbols' size.
- **It shows by `group-hover`, `group-focus-within` and `pointer-coarse:`**, on a tile that is a
  `group`. Tailwind v4 compiles `group-hover` inside `@media (hover: hover)`, so a phone never sees
  it, and `pointer-coarse:` is what keeps the mark on there.
- **It is `opacity-0` at rest, never `invisible`**, which would take it out of the accessibility
  tree and the tab order both: a screen reader would not hear it and Tab arriving from the tile
  before would pass it by. `discover.spec.ts` checks that it is there by its role and name at rest,
  and goes red with `invisible` there, in Chromium and in Firefox.
- **It comes after the name in the page**, placed over the cover by the tile's `relative`, so a
  screen reader hears what a tile is before what it does and Tab goes from the heading, where Load
  more leaves the keyboard, to the mark and then the add.
- **The card is the cover's box**, `aspect-[5/7]` on the card's ground, with the eye, *Hidden*,
  the sentence and Undo; the name under it is the tile's heading, muted.
- **The line is a button, the eye before the count**, beside the Back link in the heading's row; it
  is drawn from the first hide on and not at nought.
- **The dialog is the share dialog's frame**, with `useModalPanel`'s keyboard. A row is the column
  header's list of what it leaves out, with *Show again* as a small bordered button beside it. The
  list scrolls within itself past half the screen.
- **Decided in the build**: the dialog once every game in it has been shown again says *Nothing
  hidden.*, since the way in is a count not drawn at nought; and the Undo carries the game's name to
  a screen reader, *Undo hiding Dead Cells*.
- **The keyboard's move to Undo after a hide by the pointer draws no ring**: `:focus-visible` is
  false on it, so the card looks as rendered.

### A game finished long ago

**A panel over the tile when the ✓ is pressed, a Day \| Year switch beside each of the journal's
dates, and a year printed as a year wherever a pass's date shows.** Every pick was the
recommendation. What the panel does is `docs/games-igdb.md`'s, under **The ✓ asks when it was
finished**, and the switch's is `docs/journal.md`'s.

- **The ✓'s question opens over the tile**, a panel 288px wide above the add, its right edge on the
  ✓'s, held 8px inside the window: the cover's own place fits neither the strip's cover nor a wall
  tile.
- **The year added last is already in the box, selected.**
- **The journal's year mode is a Day \| Year switch beside each label**, not a select, which ran
  past the drawer with two days.
- **The panel's words are *In · Add · or · Today · I don't remember***; *Add in 2021* pushed *I
  don't remember* to a second row.
- **A year after a word reads *Completed in 2019* and *finished in 2019*, and on a card the year
  alone**, *2019*: *in 2019* on a card read *Puzzle in 2023* on a phone.
- **On the Stats page a year's undated finishes come after December, behind a rule, labelled with
  the year**; **a year with no days is the group alone**; and **All years is a row per year at every
  width**.
- **The order rule reads *Cannot be earlier than Started.***, one line at every width.

The look:

- **The panel is the card menu's panel at a width of its own**, `fixed z-30 w-72`: the question
  beside a × named *Cancel*; *In* and *Hours played* before their boxes, the hours' with *optional*
  inside; then *Add* in the accent, *or*, *Today* and *I don't remember*. Its width never changes;
  a film's, with no hours box, is shorter.
- **The ✓ holds its hover fill while the panel is open**, `aria-expanded:bg-hover
  aria-expanded:text-accent`, so the panel is seen to be its. On Ember that is red.
- **A refusal is a line under the boxes in the order rule's red**, `text-xs text-danger`, the
  year's first, placed by the rule the year's words were picked under.
- **The switch is `h-5`, and `h-7` under a coarse pointer**, so the date row keeps its height. It
  is `lib/SmallSwitch.tsx`, shared with the release calendar's *Agenda · Month*.
- **The year's group has a rule before it from `sm`**, since *Dec* and *2024* read as one label
  without it; on a phone it is a row after December's with none. **All years' covers are `w-8` at
  every width**, the phone's: given a stack's `sm:w-full`, a cover in a row is as wide as the panel,
  and the page ran to 15,764px.

### Your queue

**A page of its own, the paste box and the queue side by side at 1440 and stacked on a phone, a box
on every row, the bar under the queue's heading or pinned to a phone's foot, and a fourth quarter on
every tile.** Every pick was the recommendation. What a line matches and the tile's quarter are
`docs/games-igdb.md`'s, under **A pasted list, matched** and **Adding straight to a column**; the
adds are `docs/board.md`'s.

- **The queue lives on a page of its own, `/board/games/queue`**, never a panel over the board or a
  strip under the search box, which would have moved the board on every visit.
- **The way in is *Adding a lot at once? Open your queue***, a line of its own under Discover's while
  the box is empty and searching titles, the same words always; and from Discover, ***Your queue* in
  the header**, before *Back to your board* and drawn as that is, with the queue's mark and no
  count.
- **The tile's part is a fourth quarter of the one control**, the queue's mark; **a tile once queued
  says *In your queue* where the control was**, as a title on the board says its column.
- **A line found goes into the queue at once**, *In your queue* with *Not this one* beside it, which
  takes it back out and offers the choices.
- **What a line says**: the line as typed above every answer, so a wrong match is read against what
  was written; the title with its cover, year and platforms; *Which one?* with the choices side by
  side, and *Nothing is an exact match* after it for nothing close; *Not found* with the line in a
  box to edit; *On your board · Completed*; *Not out yet, so not queued*; and *Looking…*.
- **Every line stays in the box** until *Paste more* or the page is left.
- **Selecting is a box on every row, always, with *Select all*, and Shift for a run on a desktop.**
- **The bar is under the queue's heading on a desktop, staying at the top of the window as a long
  queue scrolls; pinned to a phone's foot.**
- **The queue's order is the order the titles went in, the first on top**, so a pasted list reads
  as written and lands on the board that way.
- **A title's platforms are IGDB's short names, the first three in IGDB's order**, *2015 · PS3, PS4,
  PC*; the app's own names, sorted, cut a third of the lines and opened the 1991 *Link to the Past*
  with *New Nintendo 3DS*.
- **While a selection goes in, *Adding 2 of 3…* in place of the controls**, nothing to press until
  it is done.
- **Once added, a line under the heading**, *2 added to Completed, in 2019.*, until the next
  selection, **and a title the board already had stays on its row**, *Already on your board ·
  Playing*, with no box and no ×, until the page is left.
- **An add that fails stops there**: the API's words in red over the bar's controls, what was not
  added still selected, and *Add* again the retry. Carrying on past it would land a retry out of
  the queue's order.
- **The box's other lines are each as drawn**: a question IGDB failed, in its words in red, with
  *Search again* and *Drop it*; *Nothing else found* after *Not this one* finds nothing; *Edit the
  line*, the choices still there; *Already in your queue*; and a count naming every state, *8
  lines: 0 found, 4 to settle, 1 on your board, 1 not out yet, 1 already in your queue, 1 not looked
  up.*

The look:

- **The page is Discover's frame**, the paste box and the queue in two halves from `lg`, one column
  below. **The bar pins below `md` (`SIDE_BY_SIDE`), not below `lg`**, so from 768 to 1023 the
  halves stack and the bar stays under the heading.
- **The paste box is a well**, with an example list for a placeholder and *A year in brackets picks
  between two of one name.* under it. **A line** is the typed words in curly quotes, then the
  answer; a choice is a small bordered card, its border the accent under the pointer.
- **A row in the queue is a card**, its border the accent while selected, with a box, a cover, the
  name and facts, and a × named *Take Celeste out of the queue*. A title the board had already is a
  well row with no box and no ×.
- **The bar on a desktop is `sticky top-2`**; on a phone it is a sheet fixed to the foot, and the
  queue gains `pb-24` so its last row clears it. It reads *3 selected*, *Add to* and a select of the
  board's columns, opening on Completed, then for Completed *In* and a year box, *Add* in the
  accent, *or*, *Today* and *I don't remember*, the ✓ panel's own buttons (`queue/parts.tsx`), and
  *Take out of the queue* in words at its right end. A refused year is the panel's words under the
  controls, in red. Red on its card and on the box is at least 5.05:1 in every theme.
- **The quarter is the thirds' button at a quarter's width**, `QueueSymbol` drawn as + ▶ ✓ are, and
  *In your queue* in the control's place is muted with the mark before it.
- **Shift with Space on a box is read from the key as well as the click**, `spaceWithShift` in
  `lib/useSelection.ts`, which the board's Select mode shares, because **a click from a key carries
  Shift in Chromium and none in Firefox**: Shift+Space on a box fires a click whose `shiftKey` is
  true in Chromium and false in Firefox. Read from the click alone, a run selected one box in the
  user's browser and the whole run in the e2e suite's, which is Chromium alone, so every case was
  green over it; a run in Firefox found it. With the key's note taken out, *the keyboard selects a
  run with Shift …* in `e2e/queue.spec.ts` goes red under `--browser=firefox` and stays green in
  Chromium. A mouse's Shift-click carries Shift in both.

### Moving several cards at once

**A column's *Select* in its header, a box before each card's stripe, the accent's edge on a
ticked card, and the bar floating at the window's foot with a *Done* of its own.** All eighteen
picks were the recommendation. What the mode and the moves do is `docs/board.md`'s, under **Moving
several cards at once**.

- ***Select* sits in the column's header, after *Pick* on Backlog and before the sort control**,
  *Done* in its place in the accent while the column selects: one press, and the mode is on the
  board for anyone to find, where a card's ⋯ menu would hide it.
- **The bar floats at the window's foot, centred, from `md`**, so nothing on the board moves when it
  comes; **pinned to a phone's foot**.
- **A card's box sits before the stripe**, where the queue's rows have theirs.
- **A ticked card wears the accent's edge**, as a ticked queue row does, besides the filled box.
- **A move into Backlog says what it clears**, *Backlog clears their 3 start dates.*, a muted line
  under the bar's controls, only when a ticked card has a start.
- **A quiet *Done* at the bar's end too**: the bar is the one part of the mode always on screen, a
  long column scrolls its header away, and a phone has no Escape.

The look:

- ***Select* is Pick's frame**, `HEADER_BUTTON` in `pick/PickButton.tsx`, with a 14px ticked box;
  *Done* is in the accent with no glyph. One button, `board/SelectButton.tsx`, so the keyboard on
  *Done* stays on *Select*.
- **A card in the mode** is `CARD_CLASS` with `cursor-pointer`, and `border-accent` in
  `border-card-line`'s place once ticked, never beside it: two border colours on one element are
  the stylesheet's to order. Its box sits in a line before the stripe, named *Select* and the title.
  *Select all*, or *Select the 100 shown*, is the queue's, over the cards.
- **The bar from `md`** floats in a `pointer-events-none` layer fixed to the foot, holding the queue
  bar's frame with a deeper shadow; **below `md`** it is the queue's sheet. *3 selected in On Hold*
  side by side, *3 selected* on a phone; *Move to* and its select; for Completed the queue's year
  form in two groups, *In [year] Move* and *or Today I don't remember*, so a narrow bar breaks
  between them and never leaves *or* at a line's end; *Done* at its end in `queue/parts.tsx`'s
  `QUIET`; and the Backlog line. The question a finished pass asks of the lot is the card question's
  tinted box, in place of the controls.
- **z-10, under the journal.** The prototype's z-30 was a screenshot's: the rest of the board still
  opens a journal while a column selects, from a search result, the calendar or another column, and
  the drawer's scrim is z-10 too, later in the page, so it covers the bar as it covers the board.
- **The page gains the bar's room at its foot while it is up**, measured with a `ResizeObserver`:
  a spacer as tall as the bar and its 16px off the foot from `md`, or the pinned sheet's height
  on a phone, so the last thing on the page can always be scrolled clear of it.
  `e2e/select.spec.ts` measures what is last on the page against the bar's top.
- **The bar is in the page, not portalled to `<body>`**, so it takes the theme's ink from `<main>`'s
  `text-fg`, as the queue's does; a portalled bar drew its count in the browser's black.
- **The Backlog line is written in the prototype's runs of text**, with a comment saying why: where
  React splits words into text nodes moves a glyph by a sub-pixel (**Checking a build against its
  prototype**, below).

### Settings and the palette

**The themes in a palette of their own in the header, and Settings a dialog behind a gear beside
it.** What each setting does is the area's own file.

- **The themes are a control of their own in the header, the user's answer**, over a row in
  Settings opening them.
- **It opens the list of names and hints, in a 224px dropdown**, not swatches.
- **The header is a palette and a gear, the user's pick** over the word *Theme*, which wrapped *Sign
  out* on a phone: they keep a 390 phone's header one 32px row with *Sign out* on one line.
- **Settings is a dialog, 768 wide from 768px, the user's pick over the journal modal's 672**:
  *Every board* beside this board's settings, *Your data* across the foot, the user's pick, and one
  scrolling column on a phone.
- **One line a choice**: its name and a switch, the Day \| Year switch made larger, on a 5rem
  column; boxes side by side. The panel's headings and rows ran a fifth taller at 1440 and half
  again on a phone.

The look:

- **The palette is `HEADER_ICON_BUTTON`**, Settings' old bordered button with a 16px drawing in its
  word's place. The gear is eight teeth round a hole, worked out once at module load. Each is named
  in words for a voice, and in a tooltip.
- **The palette's dropdown is the old panel's top**, with its keyboard: Escape and a press outside
  close it, and Escape hands the keyboard back to the palette.
- **The dialog is the share dialog's frame at 768**, `md:my-auto` in a scrolling column as the
  picker is, and 16px from the top on a phone. Its halves are headed *Every board* and the board's
  own name. A choice is a row of its name on a 5rem column and a radiogroup of two or three halves
  in a bordered frame. **A board's setting shows only where the board has it**: the wheel where
  `picker`, Your pace where `journal.setHltbId`, Discover's row where `discover`, Sharing where
  `share`, the spreadsheet where `export`.
- **The Journal switch is not drawn below 768px**, where the journal fills the screen whichever is
  stored, through `SIDE_BY_SIDE`, the board's own breakpoint.
- **Sign-up is a choice like the others, *Closed* \| *Open*, under *Dates***, the user's pick over a
  group of its own with the address in a box. It is drawn for the admin alone. **Closed, the line
  under it names the newest account**, *Newest account: Dana Reyes, Dec 12, 2026.*, the user's pick
  over leaving it out: that is how you see that the person you opened it for is the one who came in.
  It is the newest that is not your own, so alone there is nobody to name. Then *Open, it closes
  itself after one new account, or a day.* **Open, it says when**, *Open until tomorrow at 3:41 PM,
  or the next new account.*, with *Copy the address* after it, since the installed app has no bar to
  copy it from; where the browser will not copy, the address is shown beside the button to be copied
  by hand.
- **It shows the answer pressed while that is on its way and takes no second press, and a press on
  the answer it already has does nothing.** It draws nothing until the first answer is in, where a
  guess would flip a moment later. A failure is the share dialog's line, *Couldn't open sign-up. Try
  again.* **Where the server's own setting holds sign-up open** it says *Open to everyone* with no
  switch, since no press could close it, and that the setting is why; that form was not rendered for
  the user.
- **`useModalPanel` moves the keyboard in without scrolling.** With all seven settings in, the
  dialog is taller than a phone, and focusing it scrolled its column to show as much as it could,
  which put it at the top of the screen instead of 16px under it. Every panel opens at its top, so
  none needed the scroll.

### A theme of your own

**Three colours, made from one of the eight, in a panel beside the board that repaints behind it.**
All thirteen picks were the recommendation:

- **A person sets the ground, the card and the accent**, and the other seventeen are worked out as
  the theme it is made from works them out.
- **A pair that cannot be read gets a warning under the colour it answers to, and the theme can
  still be kept**: it is your own screen. Never a keep refused, nor a colour nudged until it reads.
- **It is made in a panel beside the board with no scrim**, the journal drawer's box, so the board
  repaints as you pick; **a sheet over half a phone's screen**, so a card stays in view.
- **A colour's control is the browser's swatch and a box beside it** that takes a typed or pasted
  colour, whatever a browser's picker does.
- **Its name in the list is *Your own · From Shelf Dark***, one line with every base.
- **A strip, *Not on the board***, shows what the board would not: a delete button, the three
  ratings, a found word, danger's text and the delete warning.

**How the other seventeen are worked out** (`theme/derive.ts`, ported from the workshop's
`derive.mjs` operation for operation, so it makes the four rendered themes value for value):

- **A colour between two others stays as far between them**, with the same small lean off the
  line: the well between the card and the ground; hover, both lines and Dropped's grey between the
  card or the ground and the text; the drop tint between the well and the accent.
- **A colour there to be read keeps its hue and chroma and has its lightness solved** until it reads
  on the new card as it read on the old: the text, when unchanged, in the ground's hue; the quiet
  text, on the line from the text to the card; danger, ok and the three ratings; and the delete
  chip's label on its fill. Where no lightness reaches the old contrast it goes as far as it can,
  which is why a dim card made from Frost gets black text.
- **The card decides light or dark, at a luminance of 0.179**, where black and white text read
  alike. The scrim and the card's shadow follow it, so a dark card made from a paper theme wears
  Shelf Dark's, and the card's outline is the base's choice: Dusk, Blood Red and Console keep one.
- **Measured by making each of the eight from each of the other seven with its own three colours**,
  56 themes, every token against the real one in OKLab: within a register the well and hover land
  a median 0.5–1.3 off, both lines, the quiet text and the drop tint 1.5–2.5, and the text 4.1,
  Almanac's brown ink carried to the papers that have none; across registers the worst reach 20–25.
  `derive.test.ts` holds the derivation to each token's median and worst, and holds the 56 to no
  more than two of their 952 pairs under a bar, as they leave quiet text on the ground at 4.43 in
  Almanac made from Dusk and the accent under the pointer at 4.40 in Ember made from Shelf Light.

**The markup is the prototype's, class for class** (`theme/ThemePanel.tsx`, `theme/ThemeMenu.tsx`):

- **The list** keeps the radios and adds *Your own* as a tenth with *From* and its base's name as
  the hint; under a rule, *Make your own…* or *Edit…* in the accent, indented under the names.
- **The panel** is a sheet up to half a phone's screen and the drawer's box from `md`, over a
  transparent `fixed inset-0 z-10` layer that takes a press on the page and does nothing with it:
  with no scrim, nothing would say whether a press there kept or cancelled. The column switcher on
  a phone, at z-15, stays above it.
- **A colour's row** is its name, the swatch and the box, with what it paints under them, and *, as
  Frost’s* after it while the colour is the theme's own. The box is taken only once it holds a
  whole `#rrggbb`. A dark card's swatch nearly vanishes on the card it is drawn on, which is the
  box's other reason.
- **A warning** is the danger tint with a ⚠ hidden from a voice, under the colour its pairs answer
  to: the accent's pairs to the accent, the two on the ground to the ground, the rest and the
  stripes to the card. *Hard to read: the accent on a card (2.45:1) … Text needs 4.5:1.* and *Hard
  to see: … A mark needs 1.4:1.*, ratios to two places; it describes both of its colour's controls
  to a screen reader. Its own text is one of the pairs it checks, *text on the delete warning*.
  HowLongToBeat's chip is not checked, being one colour on every theme.
- **Keep and Cancel are pinned to the sheet's foot**, `sticky -bottom-4 -mx-4 -mb-4 mt-auto`: a
  sticky child of a padded scroll box sits as far above the foot as the padding, so it reaches
  down by as much, and its margins with it, `md:-bottom-5` with the drawer's `p-5`. The corner's
  × is named Cancel, because it does what Cancel does.
- **A stripe is named as a card prints its genre**, from the first built board that paints it:
  *the Horror genre stripe*, *10 genre stripes, Puzzle the faintest*. Named by its token, a stripe
  read as *Rpg*.

What is known and not of a browser's own picker:

- **The keyboard and the live repaint hold in Playwright's Firefox**, `theme.spec.ts` whole, the
  swatch driven as well as the box. **The open picker is not measured**: headless browsers open
  none, in either engine, so whether Firefox on Windows repaints as you drag in its picker or only
  on OK is still for a person's own browser to say, and the box works either way.
- **Playwright gives `<input type="color">` the textbox role**, where jsdom gives it none, so a spec
  that asks for the textbox *Card* finds the swatch and the box both; `theme.spec.ts` finds each by
  its label and its type.

### The sign-in page

**The app's name and what it is on the card, beside the README's hero, with the journal and Stats
under them, each on a backdrop of the theme's own colours and in the theme's light or dark.** Twelve
of the fourteen picks were the recommendation; where signing in lands is `docs/auth.md`'s.

- **The heading is *HobbyTracker***, as the README opens: *Continue with Google* already says what a
  press does.
- **The sentence is the README's first line**, its nouns the built boards' own (`shell/whatItIs.ts`),
  so a fifth joins by being built.
- **After a delete, the card alone, as it was.**
- **While sign-up is closed, a line under the buttons**: *Sign-up is closed for now. If you already
  have an account, sign in as usual.* Under them, where it is in nobody's way who has one, so a
  stranger is told before being sent to Google to find out.
- **A refused sign-in is the card alone, *Sign-up is closed* its heading**, as a delete's is, since
  what just happened is the question. Its words are for the two people who meet it, somebody new and
  somebody who pressed the other provider: *There's no account here for that Google sign-in. If you
  have an account, sign in the way you did before.* and *If somebody sent you here, ask them to open
  sign-up, then try again.* The provider's name is this page's own list's, never the address's word.
- **A sign-in that did not finish is a line in the danger colour over that one**, *That sign-in
  didn't finish. Try again.*, whether it was cancelled, left too long or failed at the provider: the
  address cannot say which, and trying again is what there is to do.
- **No credits, the user's pick over the recommendation**: the pictures are of the app, as the
  README's are.
- **Three pictures, the board, the journal and Stats, the user's pick over the hero alone.**
- **The card beside the pictures from `lg`, and first on a phone**, so the name, the sentence and
  both providers are on a phone's first screen whatever the pictures; **the hero beside the card,
  the journal and Stats side by side under them**, their tops at the first screen's foot.
- **The frame is the README's soft backdrop in the theme's own colours.**
- **Light or dark is the theme's, by the root's computed `color-scheme`**, never the device's.
- **Copies made for the page, by `srcset`**, never the GIF, which moving would weigh eleven times
  the page.
- **A share's two cards stay as they are**, each alone on the page's ground, *Make your own board*
  leading here.

**Its values are the prototype's, class for class** (`shell/SignInPage.tsx`, which says so):

- **From `lg`**, the card and the hero in a row whose `min-h-[calc(100dvh-10rem)]` centres the
  pair in the screen less 10rem, so the row under it shows its top at the foot. **Below `lg`**, one
  narrow column, the card, the hero, the journal and Stats.
- **The card is the card it was**, with the README's line in the old sentence's place.
- **The backdrop** is a gradient from the theme's ground to its accent mixed in at 16%, `p-[5%]`,
  and every picture inside it wears the card's frame.
- **The hero is the README's composite drawn by the page**, in a figure that is a container: the
  board at the top left, and the phone at the bottom right in a bezel sized in `cqw`. **The bezel
  is one of two colours `index.css` owns beside the brand colours**, `--color-bezel-light`
  `#141210` round the light picture and `--color-bezel-dark` `#2c2722` with `ring-1 ring-white/15
  ring-inset` round the dark one, since a picture of a phone is content and not chrome. The phone
  says nothing to a screen reader, being the board again; the board's words say it is there.
- **Every picture carries its own size**, the hero's two as well, so nothing waits on a load for
  its box.

**The backdrop is there because near-black themes lost the frame.** The picture's own ground
matches the page on five themes. On the light ones the frame's shadow carries its edge, but a black
shadow on near-black shows nothing, so on Shelf Dark, Console and Ember the hairline alone was left,
at 1.33 to 1.42:1. A mat of the card's surface fixed the edge and made a second white card beside the
sign-in card on the light themes, and a bright red panel on Blood Red. The soft backdrop is distinct
on all eight; on Ember a faint red glow in one corner, round the picture and never under a cover.

**What it weighs.** The copies are WebP at quality 90, the README's recipe, at 640, 960 and 1,280
for the three large pictures and 320 for the phone, in `src/shell/pictures/` for both schemes. Vite
fingerprints them under `/assets/`, where Caddy keeps a file a year. A desktop at 1x fetches about
108 KB of pictures, and the page's own code adds 2.4 KB of script and CSS to every first load,
gzipped.

**What fails quietly here:**

- **A `<picture>` with a `prefers-color-scheme` source follows the device, not the theme**: Dusk
  on a light phone would be shown the light picture. `lib/useColorScheme.ts` reads the root's
  computed `color-scheme` instead, which every theme's block stamps, System's under the device's
  own media query, and which a theme of your own sets inline; it follows a stamp, an inline style
  and, under System, the device. `theme/palettes.ts` knows each theme's scheme too, but it carries
  index.css's text, about 12 KB gzipped, and is the theme panel's lazy chunk.
- **jsdom computes no `color-scheme` from `index.css`**, which Vitest hands a test as an empty
  string, so it reads as light everywhere. A test says the scheme inline on the root, which jsdom
  does reflect, and `e2e/signin.spec.ts` proves the real themes, each on a device set the other
  way round: Shelf Light on a dark one fetches the light files, Dusk on a light one the dark,
  System the device's. **And it reads what each picture drew**, since a folder's name says which
  scheme was asked for and not what is in it: drawn small into a canvas, every light copy's mean
  luminance is 0.88 to 0.97 and every dark one's 0.11 to 0.13, so the case's line at 0.5 has room
  on both sides.
- **Padding in `cqw` on the `@container` element itself resolves against an outer container**, or
  the window when there is none: the backdrop's 5cqw came out 72px at 1440. A percentage is of
  the column, which is what `p-[5%]` is.
- **On the development server every copy is a module of its own**, since `import.meta.glob` with
  `?url` imports each, and the page asks for all twenty as modules whichever it draws. A spec
  counting fetched pictures counts images alone (`request.resourceType()`); a production build
  has no such requests, only the addresses in its script.
- **`loading="lazy"` holds back almost nothing this near the first screen**: a strip of nine stills
  fetched all nine on arrival at 1440. So the page asks for none lazily, and what it weighs is what
  it fetches.

### What's new

**The app says what changed in each update, from a changelog it ships, to whoever is signed in.**
Fifteen of the sixteen picks were the recommendation; the last month's features written up too was
the user's. The changelog's rule is CLAUDE.md's, the marker is `docs/auth.md`'s and a page that is
behind is `docs/deploy.md`'s.

- **A new entry is offered by the word *What's new*, first in the header's top right**, opening a
  panel under the header's right edge, and gone once opened; **on a phone by the line under the
  header**, *New*, the newest's heading and *and more*, and *See what's new*. Never a dialog on the
  first visit after a deploy, which would have opened on a third of the days.
- **An entry is a heading and a sentence**, its day beside the heading.
- **A page that is behind says *Updated* and *Reload* in the word's place**; on a phone the line,
  *HobbyTracker has been updated since you opened this page.*
- ***Make your own…* on one says so in the palette's own list**, which stays open.
- **Settings' row is last in *Every board***, under *Boards in the header*.
- **It counts as seen when it is opened**: offered visit after visit until then, one word however
  many wait.

**Its values are the prototypes', class for class** (`news/WhatsNew.tsx`, `news/ChangeList.tsx`,
`news/Updated.tsx`, `news/EveryChange.tsx`):

- **The word** is *Sign out*'s frame in the accent. **Its panel** hangs from the header's top-right
  row, made `relative` for it, `z-30` and 416 wide, never past the screen; the entries scroll past
  `min(70vh, 40rem)`, over a foot, *Every entry is in Settings, under What's new.*
- **An entry** is an `article` ruled from the next: its heading, its day at the line's end, written
  as the board writes a day and in Settings' order, and its sentence, a control's name in italics.
  A day, so it never meets the journal's zone.
- **The phone's line** is a card under the nav: *New* in the accent, then the heading, then *See
  what's new* in the accent, wrapping as it must; open, the panel's heading and a × over the
  entries. It moves the board down; the word moves nothing.
- ***Updated*** sits beside *Reload*, the word's frame; the phone's line is the news line's frame.
  ***Reload*** is the only way on, and nothing reloads by itself.
- **The palette's notice** sits under *Make your own…*, its sentence and *Reload*.
- **Settings' row** is the share row's `ROW` with a 14px four-point sparkle, and its line `LINE`.
  **Every entry** opens in the share dialog's frame over the scrim, with `useModalPanel`'s keyboard:
  *What's new* and its line, *What changed in each update, newest first.*, then every entry.

**The keyboard.** The word is a toggle, and its panel follows it in the page's order, so Tab goes
from one into the other. **Shut, the word is gone, so the keyboard goes to the gear**, which holds
every entry, as the panel's foot says: from the word, its ×, Escape, the phone's × and every
entry's dialog. A press elsewhere shuts the panel, as it shuts the palette's list, and leaves the
keyboard where it was.

**At 768** the word, the name, *Sign out* and both icons sit in one row beside the title, and the
panel's 416 lies over the board's right half.

**What fails quietly here:**

- **A press that waits for a chunk keeps the list open meanwhile.** *Make your own…* loads the
  panel's chunk before drawing it, so the list stays for the moment the chunk takes and shuts as the
  panel opens; that is the catch, not a delay to remove. A `lazy` drawn first fails into React,
  and with no boundary anywhere the app unmounts.
- **A case that a page shows nothing can pass before the page could have shown anything.** The
  sign-in page and a share are drawn before the session's answer arrives, so *is never on a share*
  passed with the line planted in the share's frame. They now hand the page the session and let
  it settle first, and the plant turns them red.
- **TanStack tells a query's readers on the next task, not when its data is set.** A test that
  sets the cache and looks at once sees the page from before; the never-on cases let that task run
  inside `act`.
- **A session nothing reads is collected at once in a component test**, by `renderWithProviders`'
  `gcTime: 0`, so Settings alone, which never asks who is signed in, finds no session to write the
  marker into unless the case keeps the cache.

### Checking a build against its prototype

**A look built from a picked prototype is measured against it pixel for pixel before it ships**:
the prototype's server beside the app's own, the same staged answers to both, each state reached as
a person reaches it, and a script in the gitignored `workshop.local/<feature>/compare-built.mjs`.
Each feature's count of states and what differed is in its section of the archive. What the
comparisons have found that will be found again:

- **Show the script can see.** Plant a change, a gap 4px narrower, and count the pixels it finds,
  before trusting a run that finds none.
- **Chromium keeps a select's text where it was laid out.** One laid out under one theme and
  switched to another sits a pixel off one laid out wearing it, with no computed style different.
  Lay each page's `<select>`s out afresh before the shot of a page whose theme changed under it.
- **Chrome paints its own select controls one of two ways after a page has been pressed.** Two
  states can differ on a first load in the selects alone and match on the second; compare a second
  load before believing the build.
- **Where React splits words into text nodes moves a glyph by a sub-pixel**, and anything sized by
  the text moves with it. Write a line in the prototype's runs of text.
- **A prototype portalled to `<body>` draws in the browser's black**, out of `<main>`'s `text-fg`;
  give its page the theme's ink, or the build differs for being right.
- **A positioned box is painted after the boxes in flow**, so dropping a `relative` that places
  nothing can still move a shadow from over a neighbour to under it.
- **After a press of the pointer the browser draws no focus ring**: `:focus-visible` is false, so a
  build that moves the keyboard where the prototype did not still looks as rendered.
- **A first run can differ and three after it match.** Then it was the shot, not the build.

### The page's ground

**The root carries the theme's ground, not only `main`.** `main` paints `bg-sunken` and is at least
a screen tall, which was enough until something ran past it: a Settings panel hanging from the
header once reached below `main` over a short board, and the page there showed the browser's own
colour, white on the light themes and a near-black that is not the theme's on the dark ones. `html`
gets `var(--sunken)` too, in `index.css`'s base layer, so there is nowhere for the ground to stop.
Settings is a dialog now, so nothing hangs past `main`; the root keeps the ground for whatever does
next, and for an iPhone's bars. *Paints the theme’s ground on the root, not only on the board* in
`layout.spec.ts` compares the root's computed colour with `main`'s, and was red first.

### The icon, and the bar above the page

**A journal with three of the hobbies stuck on its cover, on Shelf Light's paper.** A controller
for games, a television for films, TV and anime, and headphones for music, each a die-cut sticker
on a black notebook with an orange elastic and a red ribbon. The user asked for the hobbies
themselves, not necessarily all in one icon, and picked the journal over the recommended Telly, a
TV wearing headphones on a book. It replaced a first icon of two pieces of box art, the front one
ticked off. What the eight drawings and the first icon's four showed — worth reading before a third
drawing — is in #1 of the archive. A browser that held the old icon may show it for up to four
hours after a change, because Cloudflare sends the icons with that long (`deploy.md`).

**Three drawings, because the places an icon goes want different things.**

- `icons/icon.svg` is full bleed, for the platforms that round the corners themselves: an
  iPhone's home screen, and a manifest icon of purpose `any`.
- `icons/icon-maskable.svg` is the same drawing inside the circle, 80% of the width across, that
  Android's launchers crop to.
- `public/favicon.svg` keeps one sticker, the controller, drawn larger for 16px. It sits on a
  rounded tile, because a browser draws a favicon exactly as it is.

**A sticker's border is the object's own shapes stroked wide, not a filter.** The outline of a
group of shapes is the outline of each one, so each object is drawn once in `<defs>` beside an
`-outline` group of its shapes with no paint of their own, and a `<use>` with a wide stroke paints
them as the border, then again as the shadow. The parts that are lines (the TV's ears, the
headphones' band) are grown as wider lines instead, which is why they have ids of their own. A
border is 15 units of the cover wide whatever the sticker's scale, so its stroke is 30 divided by
that scale. `icon.svg`'s comments say the same beside the numbers.

`npm run icons` renders the PNGs and the `.ico` from those with Playwright's Chromium. The outputs
are committed, so neither a build nor the Docker image needs a browser. The file set is the one
Evil Martians' favicon guide still recommends: a 32px `.ico` carrying `sizes="32x32"` so Chrome
takes the SVG instead, the SVG, a 180px Apple touch icon, and 192, 512 and maskable 512 in the
manifest.

**The drawings' colours are copies, and that is the exception to this file's first rule.** An
icon is drawn before any stylesheet exists. Its ground is held to Shelf Light's `--sunken` by
`manifest.test.ts`, which is what makes the splash, the icon and the default theme one colour. The
genre hues on the stickers are art, listed in `icon.svg`'s header and not held.

**The bar above the page follows the theme.** Chrome on Android colours its address bar from
`<meta name="theme-color">`, and so does the installed app's status bar. Each theme's colour is its
ground, `--sunken`:

- **System's two tags are written into `index.html`** with media queries, one per scheme, and
  nothing changes them. A phone switching to dark at sunset takes the bar with it.
- **A chosen theme gets a third tag, ahead of them**, because a browser takes the first that
  matches. The pre-paint script writes it on a load, from its own copy of each ground, which
  `theme.test.ts` holds to `index.css`. `applyTheme` rewrites it when the theme changes, reading
  `--sunken` back from the stylesheet, which by then is there to ask.
- **A theme of your own's bar is its own ground**, kept with it, before the bundle and after; or its
  base's, where the kept ground is not a colour. In the panel that makes one, the bar follows the
  ground as it is picked.
- **System's manifest, the one `index.html` links, is Shelf Light's ground in both colours**:
  `theme_color` is the bar before the page has loaded, and `background_color` the splash.

**The installed app's bar at the bottom follows the theme too, a day or so behind.** On the user's
Android phone, with Dusk chosen, the installed app's navigation bar stayed the manifest's paper
while the status bar wore Dusk. Chromium's own source says why: since Chrome 153, stable from 8
September 2026 ([CL 8077818](https://chromium-review.googlesource.com/c/chromium/src/+/8077818)),
an installed app's navigation bar is its manifest's `theme_color`, that field alone, read from the
copy kept in the installed app when Google's server built it; before 153, Chrome left the bar to
Android. It is applied again on every change of the page's `theme-color`, in the manifest's colour
each time. The page reaches the bar only while the app draws edge to edge, and an installed app
does that only in an experiment that is off by default, with a second switch for a standalone one
([CL 8447912](https://chromium-review.googlesource.com/c/chromium/src/+/8447912)). So:

- **A chosen theme links a manifest of its own**, `public/manifest-<theme>.webmanifest`: System's
  in everything but `theme_color`, which is the theme's ground. The pre-paint script links it on a
  load and `applyTheme` when the theme changes, by `manifestOf` in `theme.ts`, whose rule the script
  repeats and `theme.test.ts` holds. `background_color` stays the paper, because the icon is drawn
  on it.
- **Chrome builds the app again with it the next time it checks**: on a launch, at most once a
  day, and then once the app is closed and the phone is charging on Wi-Fi (`WebApkUpdateManager`,
  and web.dev's *How Chrome handles updates to the web app manifest*). It follows a manifest at a
  new address because the `id` is the same (`webapk_update_data_fetcher.cc`), which is why every
  other field is held to System's. `about://webapks` asks for an update by hand, and shows each
  installed app's *Theme color* and *Check for Updates Less Frequently*: checks every 30 days
  instead of every day are what a failed update leaves behind.
- **System keeps its manifest**, since a bar a day behind could never follow the device at
  sunset, and Shelf Light shares it. **A theme of your own links its base's**, so its bar at the
  bottom is its base's ground: a manifest is a file, and one for any colour would need a route to
  write it.
- **Nothing else would have done it.** Chrome reads no dark-scheme colours from a manifest: the
  parsing was deleted on 21 May 2024, *"as this feature is not shipping"*
  ([CL 5532134](https://chromium-review.googlesource.com/c/chromium/src/+/5532134)). A manifest
  with no `theme_color` would hand the bar back to Android's own light or dark, which follows the
  device rather than the theme.
- **A fresh install wears the theme at the bottom**, which proves the link and the files. **An app
  already installed following a new address under the same `id` is not seen, and will not be
  checked**: the user's call, since theirs is the only install. Its bar should follow within a day
  or two with no reinstall.

**An iPhone takes none of this.** Several developers report that Safari 26 ignores `theme-color`
and takes its bars' colour from the page's own background, or from a fixed bar at the top. The
root carries the ground (**The root carries the theme's ground**, above), so the bars should follow
every theme from `index.css` alone. That is unmeasured, and nobody here has an iPhone to measure it
on.

What fails quietly here, each found while building it:

- **XML refuses `--` inside a comment, and an SVG that is not XML is not drawn at all.** The first
  `icon.svg` named `--sunken` in its header. Chromium answered *"The source image cannot be
  decoded"*, naming no line. The header names the tokens without their hyphens.
- **Playwright's default headless browser has none of Chrome's install machinery.** Asked through
  `Page.getInstallabilityErrors`, it answered nothing at all for a manifest with `display:
  "browser"` and for one with no usable icon. `e2e/install.spec.ts` pins `channel: 'chromium'`,
  where both are reported, and expects exactly `in-incognito`, because every Playwright context is
  incognito. It is the same trap as a scroll gesture headless Chromium accepts and never performs.
- **Chrome is more lenient than its own criteria.** It installs with one plain icon of 144px or
  more, where the criteria ask for 192 and 512. `manifest.test.ts` holds the criteria, not
  today's leniency.
- **jsdom has no `media` property on a `<meta>`.** Setting one creates a plain property that no
  selector sees, so `theme.test.ts` sets the attribute.
- **A missing icon is a 200.** Vite and Caddy both answer a path with no file by serving
  `index.html`: on the production image, `/no-such-icon.png` came back `200 text/html`. Both test
  layers read the bytes rather than the status.
- **A drawing changed without `npm run icons` reaches only the tab.** `favicon.svg` is served as
  it is, so a tab shows the new drawing while every PNG a phone installs keeps the old one, and
  nothing else fails. `e2e/icons.spec.ts` holds each picture against its drawing, drawn by the
  browser at the picture's size: a picture of its own drawing differs by more than 32 levels in at
  most 2 pixels in 10,000, and one of the drawing before it in 38 to 52 in 100. Checked red with the
  journal's drawings and the covers' PNGs.
- **That check needs the headless shell, the browser `render.mjs` draws with.** Full Chromium,
  which `install.spec.ts` pins for the reason above, draws a shape's edges differently: up to 8
  pixels in 100 differed, and at 32px 14 in 1,000 by more than 32 levels, enough to fail a picture
  that was right. So the check is a spec of its own: `channel` is a worker option, which Playwright
  takes for a whole file or a whole project and refuses in a describe block.
- **A `<use>` naming an id the file does not have draws nothing.** Each sticker is three to five
  of them, so a misspelled id takes a border, a shadow or a whole object out of the tab and every
  PNG alike. `manifest.test.ts` holds that every drawing names only parts it defines, checked red with
  one id misspelled.
- **A manifest's `id` is the app.** A theme's manifest with an `id` of its own would be another app
  to Chrome, which would never update the installed one from it, and nothing would fail: the bar
  at the bottom would simply stay as it was. `manifest.test.ts` holds every field but
  `theme_color` to System's, checked red with Ember's `id` changed.
- **An exception in the pre-paint script skips the rest of it.** The density and the journal are
  stamped after the manifest is linked, so the script leaves a page with no manifest link alone,
  as jsdom's is. Without that check three tests went red, two of them a theme of your own's.

### The hobby nav

`<nav aria-label="Hobbies">` under the header, built from `src/shell/hobbies.ts`. Adding a hobby is
the `ready` flag there and nothing else — `/board/:hobby` already exists, and the header does not
change. Films proved it: that flag, plus a file in `src/hobbies/`, was the whole of the nav change.

- **The six slugs are copies of `SeedData.Apply`'s and must stay copies.** They are what `?hobby=` is
  filtered on, and `LibraryController` answers **400** for anything not in `hobby_lu`. There is no
  `/api/hobbies` to read them from, which is why `THEMES` is a literal list too.
- **The unbuilt ones are plain text**, not disabled links and not disabled buttons: there is
  nothing behind them to operate, and a disabled control claims it would work under some other
  condition. Each also says *Soon* in words. **`AppHeader.test.tsx` counts the links off `HOBBIES`
  rather than pinning a number**, so building the next hobby is one flag rather than that flag and
  an arithmetic edit in a spec.
- **Dim is `text-muted` and nothing further.** `opacity-60` was the first attempt and was wrong — every
  theme's `--muted` is picked to clear 4.5:1 against its own surface, and fading it takes it back
  under, silently, because `index.css.test.ts` checks the tokens rather than what a component does to
  them afterwards.
- **A built hobby is a `NavLink`**, so `aria-current="page"` comes free and stays right with more
  than one of them to be current. **`boardPath()` knows `/board/:hobby`**, and the bare `/board`
  redirects rather than being retired, because bookmarks, every Playwright `goto` and
  `signInUrl`'s `returnUrl` all name it. `isReadyHobby` beside it is what `BoardPage` turns a slug
  nobody has built into the one that exists with.
- **Exactly one palette and one Settings, and it has to stay that way.** `useTheme` holds its state
  locally — themes are CSS, so there is no provider — so a second of either would read storage once
  on mount and then keep drawing the old choice. The themes are the palette's and the rest is
  Settings', so each preference has one control, and `AppHeader.test.tsx` pins one of each. **The
  Columns group is the exception inside Settings**: it is a setting the board has to hear, so it
  reads a store rather than local state (`board/hiddenColumns.ts`, and **Columns taken off in
  Settings** in `docs/board.md`), as every setting since does. That is also why the header takes
  the board's `hobby` — required, because a default is how the group would quietly go missing.
- **Boards in the header.** The nav names the boards left on in Settings, from
  `shell/headerBoards.ts`, and **always the board you are on**, taken off or not: a board taken off
  still opens at its address, by a bookmark or as the board that opens first, and the nav still says
  where you are. Settings leaves that board out of its list, with a line saying so.

`renderWithProviders` takes a **`route` option**, defaulting to `/board/games`. Its `MemoryRouter`
had no `initialEntries`, so the location was always `/` and `aria-current` could not be asserted at
all. It takes a **`path`** beside it, for a component that reads `useParams` — a MemoryRouter alone
matches no route, so `BoardPage` mounted without one is handed empty params and redirects rather
than rendering, which reads as the board being broken rather than as the harness not having said
where it is.
