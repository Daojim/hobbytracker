import { useEffect, useRef, type ReactNode, type Ref } from 'react';
import { useLocation } from 'react-router';
import { wasDeleted } from '../account/useDeleteAccount';
import { signInUrl } from '../api/auth';
import { hobbyDefinition } from '../hobbies';
import { useColorScheme } from '../lib/useColorScheme';
import { HOBBIES } from './hobbies';
import { PROVIDERS } from './providers';
import { returnAddress } from './returnAddress';
import { PICTURES, srcSetOf, type PictureName, type Scheme } from './signInPictures';
import { useForgetSession } from './useSession';
import { useSignUpOpen } from './useSignUpOpen';
import { wasSignedOut } from './useSignOut';
import { whatItIs } from './whatItIs';

/** Every board that is built, in the nav's order: what the page says the app is for. */
const BUILT = HOBBIES.filter((hobby) => hobby.ready).map((hobby) => hobbyDefinition(hobby.slug));

/**
 * The only screen you can reach without a session.
 *
 * Each provider is a link rather than a button on purpose: signing in is a top-level navigation
 * to somebody else's site, answered with a 302 that fetch cannot usefully follow. A third one is
 * an entry in providers.tsx and a config block on the server.
 *
 * The buttons are neutral and the marks are not: `bg-surface` behind `border-line` with `text-fg`
 * on it, which is the bordered-control idiom the whole app already wears, and the provider's own
 * colours only inside its mark. That is how every site that offers this does it, and it is also
 * the cheap answer here — `--accent` has no paired foreground because nothing in the app has ever
 * put text on top of it, so a filled button would have meant inventing `--accent-fg` as five new
 * values and five new rows in the contrast test. `--fg` on `--surface` is already asserted on
 * every palette. Drawing the buttons in the accent instead, which is what this did first, made
 * "Continue with Google" a green button with no Google about it.
 *
 * The ground is the whole viewport and the screen is a card on it, which is what every other
 * site does with a sign-in and is not only a taste decision. `bg-sunken` used to sit on a
 * `max-w-sm` <main>, so the theme's ground was painted in a 384px strip down the middle and
 * whatever the browser felt like either side of it — most visible on Ember, where the strip was
 * near-black and the margins were not. A full-bleed ground has nowhere to leak.
 *
 * The card is `bg-surface` and so are the two links on it, which is deliberate rather than an
 * oversight: they are separated by their borders, exactly as a bordered control on a panel is
 * everywhere else here. Giving them a different fill would make them the only raised thing in
 * an app whose buttons are all outlines.
 *
 * **Since #34 the page says what the app is, and shows it**, for the stranger a share's *Make
 * your own* sends here: the card beside the README's hero, the board with a phone over its
 * corner, and the journal and Stats side by side under them, their tops at the first screen's
 * foot. Below `lg` it is one column, the card first, so the name, the sentence and both
 * providers are on a phone's first screen whatever the pictures. Each picture sits on the
 * README's soft backdrop made from the theme's own ground and accent, and is the theme's light
 * or dark copy. Every value is the workshop's picked prototype's, `SignInProto.tsx` at
 * `?three=below`, and the built page was compared with it pixel for pixel; see `docs/design.md`.
 *
 * **It is also where a sign-in that came to nothing comes back to**, said on the address because the
 * server sends the browser here and has no router state to send it with: `?refused=google` when
 * there is no account for it and sign-up is closed, and `?unfinished` when it was cancelled or
 * failed. While sign-up is closed the page says so before anybody tries.
 */
export function SignInPage() {
  // Straight after an account is deleted the card says so, in the heading, because whether it
  // worked is the question on your mind. Picked from renders on 4 October 2026 over a line in
  // place of the intro and over a notice above it. Only the navigation from a delete carries
  // this; signing out lands on the ordinary card.
  const { state, search } = useLocation();
  const deleted = wasDeleted(state);
  const heading = useRef<HTMLHeadingElement>(null);

  // Leaving, by signing out or by a delete, forgets who was signed in, here, once this page is
  // drawn and never sooner: see `useForgetSession`. Reached any other way it forgets nothing, so
  // a visitor the gate turned away from a share's *Make your own* still has the share to go back to.
  useForgetSession(deleted || wasSignedOut(state));

  // Whether somebody new could make an account, undefined until it is known. After the line above
  // and not before it: see `useSignUpOpen`.
  const signUpOpen = useSignUpOpen();

  const cameBack = new URLSearchParams(search);
  const refused = cameBack.get('refused');

  // Where signing in comes back to: the address the gate turned you away from, or, after signing
  // out, a delete, or /signin typed, nowhere, which opens the board that opens first (#34).
  const back = returnAddress(state);

  // The theme's own light or dark, never the device's, so Dusk on a light phone is shown the dark
  // pictures. A `<picture>` would have followed the device.
  const scheme = useColorScheme();

  // The board the delete came from went from under the keyboard, which would otherwise be left
  // on the document with nothing announced. The heading is where it goes instead.
  useEffect(() => {
    if (deleted) {
      heading.current?.focus();
    }
  }, [deleted]);

  // After a delete, the card alone, as it was before #34: the question then is whether it worked,
  // and the pictures are for somebody who has not signed up yet. The workshop's pick.
  //
  // What signing in again does depends on whether sign-up is open, and nothing is promised either
  // way until that is known. Both ways in stay whichever it is, because the account deleted may be
  // the second one, and the first is at the other provider.
  if (deleted) {
    return (
      <Alone heading="Account deleted" headingRef={heading} back={back}>
        <p className="text-sm text-muted">
          Everything on your boards went with it.
          {signUpOpen === true && ' Signing in again starts a new, empty account.'}
          {signUpOpen === false &&
            ' Sign-up is closed for now, so signing in again won’t start a new account.'}
        </p>
      </Alone>
    );
  }

  // Refused, which is two people: somebody new, and somebody with an account who pressed the other
  // provider, who used to be given a second, empty board. The words are for both, and the last of
  // them for a friend whose opening ran out. The card alone and its heading, picked from renders
  // on 12 December 2026 over the whole page with a notice, for the delete's reason.
  if (refused !== null) {
    const provider = PROVIDERS.find((each) => each.id === refused);

    return (
      <Alone heading="Sign-up is closed" back={back}>
        <p className="text-sm text-muted">
          {`There’s no account here for that ${provider === undefined ? '' : `${provider.name} `}sign-in. If you have an account, sign in the way you did before.`}
        </p>
        <p className="text-sm text-muted">
          If somebody sent you here, ask them to open sign-up, then try again.
        </p>
      </Alone>
    );
  }

  return (
    <main className="flex min-h-dvh flex-col items-center gap-10 bg-sunken p-6 text-fg">
      {/* The first screen: the card and the hero side by side from `lg`, centred in the screen
          less 10rem, so the row under them shows its top at the foot; one column below `lg`. */}
      <div className="flex w-full max-w-6xl flex-col items-center gap-8 lg:min-h-[calc(100dvh-10rem)] lg:flex-row lg:gap-12">
        <Card className="lg:shrink-0">
          {/* The app's name and what it is, as the README opens (#34): a share's *Make your own*
              sends a stranger here, and the page used to ask them to sign in without saying to
              what. *Continue with Google* already says what a press does. */}
          <div className="space-y-2">
            <h1 className="text-2xl font-semibold">HobbyTracker</h1>
            <p className="text-sm text-muted">{whatItIs(BUILT)}</p>
          </div>
          <div className="flex flex-col gap-3">
            <Providers back={back} />
            {/* Cancelled at the provider, a tab left open too long, or a provider that failed:
                the address cannot say which, and trying again is what there is to do. */}
            {cameBack.has('unfinished') && (
              <p role="alert" className="text-xs text-danger">
                That sign-in didn’t finish. Try again.
              </p>
            )}
            {/* Said before anybody tries, so a stranger is not sent to Google to find out. Under
                the buttons, where it is in nobody's way who has an account. */}
            {signUpOpen === false && (
              <p className="text-xs text-muted">
                Sign-up is closed for now. If you already have an account, sign in as usual.
              </p>
            )}
          </div>
        </Card>

        <div className="w-full max-w-sm lg:max-w-none lg:min-w-0 lg:flex-1">
          <Backdrop>
            <Hero scheme={scheme} />
          </Backdrop>
        </div>
      </div>

      <div className="grid w-full max-w-sm grid-cols-1 gap-8 lg:max-w-6xl lg:grid-cols-2 lg:items-start lg:gap-12">
        <Backdrop>
          <Still
            scheme={scheme}
            name="journal-short"
            sizes={ROW_SIZES}
            alt="Hollow Knight: Silksong’s journal: its estimates, OpenCritic’s and Steam’s verdicts, how long it will take, and the pass"
          />
        </Backdrop>
        <Backdrop>
          <Still
            scheme={scheme}
            name="stats"
            sizes={ROW_SIZES}
            alt="Stats for 2026: four tiles, the finishes by month, and the ratings with the games rated 8 open"
          />
        </Backdrop>
      </div>
    </main>
  );
}

/** The card: the sign-in screen's since the first, 384px across from a phone up. */
function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`flex w-full max-w-sm flex-col gap-6 rounded-xl border border-line bg-surface p-8 shadow-xl ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * The card with nothing else on the page, for when what just happened is the question: after a
 * delete, and after a sign-in that was refused. Its heading is the answer.
 */
function Alone({
  heading,
  headingRef,
  back,
  children,
}: {
  heading: string;
  /** For a page that has to put the keyboard on the heading. */
  headingRef?: Ref<HTMLHeadingElement>;
  back: string | undefined;
  children: ReactNode;
}) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-sunken p-6 text-fg">
      <Card>
        <div className="space-y-2">
          <h1 ref={headingRef} tabIndex={-1} className="text-2xl font-semibold focus:outline-none">
            {heading}
          </h1>
          {children}
        </div>
        <Providers back={back} />
      </Card>
    </main>
  );
}

/** Both providers, each a link that comes back to `back`, or to the board that opens first. */
function Providers({ back }: { back: string | undefined }) {
  return (
    <div className="flex flex-col gap-3">
      {PROVIDERS.map(({ id, label, Mark }) => (
        <a
          key={id}
          href={signInUrl(id, back)}
          className="flex items-center justify-center gap-3 rounded-lg border border-line
            px-4 py-2.5 text-sm font-medium text-fg hover:bg-hover
            focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <Mark />
          {label}
        </a>
      ))}
    </div>
  );
}

/**
 * The README's soft backdrop, made from the theme's own colours (#34): the page's ground running
 * to the bottom right into 16% of its accent, with a `line-soft` ring. The README bakes Shelf's
 * colours into its files, which would be a near-black mat on Blood Red's oxblood page, so the page
 * draws its own. Picked from renders in all eight themes over the card's hairline and shadow on
 * the picture alone, which on Shelf Dark, Console and Ember was the hairline alone, 1.33 to
 * 1.42:1, and over a mat of the card's surface, a second white card on the light themes.
 *
 * Its padding is a percentage, of the column it is in: 5cqw on the container element itself
 * resolves against an outer container, or the window when there is none, and came out 72px.
 */
function Backdrop({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-2xl bg-linear-to-br from-sunken to-[color-mix(in_oklab,var(--accent)_16%,var(--sunken))] p-[5%] ring-1 ring-line-soft">
      {children}
    </div>
  );
}

/** Each picture wears the card's own frame, so every theme frames it in its own colours. */
const FRAME = 'rounded-xl border border-line shadow-xl';

/*
 * What the page draws each picture at, for the browser to choose a copy by before anything is
 * laid out. From `lg` the hero's backdrop is the 720px of a 1,152px row left by the 384px card and
 * the 48px gap, so the hero inside its 5% is 648 wide, its board 598 and the phone's screen 157;
 * the journal and Stats each take half the row less the gap, 552, so 497 inside. Below `lg` the
 * column is a phone's 342, so 284, 74 and 308.
 */
const BOARD_SIZES = '(min-width: 1024px) 598px, 284px';
const PHONE_SIZES = '(min-width: 1024px) 157px, 74px';
const ROW_SIZES = '(min-width: 1024px) 497px, 308px';

/*
 * The README's hero as #30 composed it, drawn by the page rather than baked on a mat: in a
 * composite 784 wide, the board 724 wide at the top left and a phone 204 wide over its bottom
 * right corner, reaching 74 lower than the board. As fractions of the figure, so it scales with
 * the column: the board 92.35%, the phone 26.02%, and the phone's corners, bezel and screen's
 * corners in `cqw` of the figure, which is a container: 34, 7 and 27 of the 784.
 */
const COMPOSITE = 784;
const BOARD_WIDE = 724;
const PHONE_DROP = 74;
const HERO_TALL =
  (BOARD_WIDE * PICTURES['hero-board'].height) / PICTURES['hero-board'].width + PHONE_DROP;

/** Half a crop's own size: the crops were taken at a device scale of 2. */
const drawn = (name: PictureName) => ({
  width: PICTURES[name].width / 2,
  height: PICTURES[name].height / 2,
});

/**
 * The board, with the same board on a phone over its corner. The phone wears a bezel, which is a
 * picture of a phone rather than a frame, in a colour of its own whatever the theme: near-black
 * round the light picture, and round the dark one a warm grey with a white ring inside, or a black
 * phone on a black board is no shape at all. The phone says nothing to a screen reader, being the
 * same board again; the board's words say it is there.
 */
function Hero({ scheme }: { scheme: Scheme }) {
  return (
    <figure className="@container relative m-0 w-full" style={{ aspectRatio: `${COMPOSITE} / ${HERO_TALL}` }}>
      <img
        srcSet={srcSetOf(scheme, 'hero-board')}
        sizes={BOARD_SIZES}
        {...drawn('hero-board')}
        alt="The games board, Backlog to a folded Dropped, each card with a cover, its genre, how long the game takes and the last note written about it, and the same board on a phone over its corner"
        className={`absolute top-0 left-0 block h-auto w-[92.35%] bg-surface ${FRAME}`}
      />
      <div
        className={`absolute right-0 bottom-0 w-[26.02%] rounded-[4.34cqw] p-[0.89cqw] shadow-xl ${
          scheme === 'dark' ? 'bg-bezel-dark ring-1 ring-white/15 ring-inset' : 'bg-bezel-light'
        }`}
      >
        <img
          srcSet={srcSetOf(scheme, 'hero-phone')}
          sizes={PHONE_SIZES}
          {...drawn('hero-phone')}
          alt=""
          className="block h-auto w-full rounded-[3.44cqw]"
        />
      </div>
    </figure>
  );
}

/** A still from the README's tour, in the card's frame. */
function Still({
  scheme,
  name,
  sizes,
  alt,
}: {
  scheme: Scheme;
  name: PictureName;
  sizes: string;
  alt: string;
}) {
  return (
    <img
      srcSet={srcSetOf(scheme, name)}
      sizes={sizes}
      {...drawn(name)}
      alt={alt}
      className={`block h-auto w-full bg-surface ${FRAME}`}
    />
  );
}
