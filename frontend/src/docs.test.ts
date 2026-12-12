import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { matchesGlob, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * What a session reads, held to the shape that keeps it cheap to read.
 *
 * CLAUDE.md is loaded into every session whole, so every character in it is paid for every time,
 * and a long one is followed less well as well as costing more. It was cut to 124,573 characters
 * on 25 August 2026 and stood at 160,858 eight days later, because it was the one place to append
 * and a rule saying not to did not hold it. So a ceiling does, and what a session learns goes to
 * the docs/ file for its area. How the docs were cut to fit is docs/plans/trimming-the-docs.md.
 *
 * And a section that code or a doc cites has to still be there. A citation naming a heading that
 * is gone sends its reader looking for something that is not there, with nothing to say so:
 * lib/time.ts sent its readers to a Time section of CLAUDE.md for months after it had moved to
 * docs/data-model.md.
 */

const REPO = resolve(process.cwd(), '..');
const read = (file: string) => readFileSync(resolve(REPO, file), 'utf8').replaceAll('\r\n', '\n');
const tracked = execFileSync('git', ['ls-files'], { cwd: REPO, encoding: 'utf8' }).split('\n').filter(Boolean);

/**
 * Characters, a line ending counted as one. A ceiling is raised on purpose, in a commit that says
 * why, or not at all: the docs grew by appending, and the number is what makes a session decide
 * whether what it is adding belongs in the archive instead.
 */
const CEILINGS: Record<string, number> = {
  'CLAUDE.md': 25_000,
  'docs/adding-a-hobby.md': 6_000,
  'docs/anime-mal.md': 30_000,
  'docs/auth.md': 70_000,
  'docs/board.md': 147_000,
  'docs/data-model.md': 47_000,
  'docs/deploy.md': 43_000,
  'docs/design.md': 141_000,
  'docs/export.md': 20_000,
  'docs/games-hltb.md': 40_000,
  'docs/games-igdb.md': 120_000,
  'docs/games-reviews.md': 21_000,
  'docs/journal.md': 74_000,
  'docs/movies-tmdb.md': 20_000,
  'docs/setup.md': 13_000,
  'docs/stats.md': 39_000,
  'docs/testing.md': 14_000,
  'docs/tv-tmdb.md': 20_000,
};

/** Written for a reader of the repository rather than for a session, so left to their own length. */
const FOR_A_READER = ['docs/api.md', 'docs/design-notes.md', 'docs/history.md'];

describe('the docs a session reads', () => {
  it.each(Object.entries(CEILINGS))('keeps %s under %i characters', (file, ceiling) => {
    expect(read(file).length).toBeLessThanOrEqual(ceiling);
  });

  it('has a ceiling for every area doc, so a new one arrives with its own', () => {
    const areaDocs = tracked.filter((file) => /^docs\/[^/]+\.md$/.test(file) && !FOR_A_READER.includes(file));

    expect(areaDocs.filter((file) => !(file in CEILINGS))).toEqual([]);
  });

  it('names only docs there are, in CLAUDE.md', () => {
    const named = new Set([...read('CLAUDE.md').matchAll(/docs\/[\w/.-]+\.md/g)].map(([doc]) => doc));

    expect(named.size).toBeGreaterThan(0);
    for (const doc of named) expect(existsSync(resolve(REPO, doc)), doc).toBe(true);
  });
});

// ---------------------------------------------------------------------------------------------
// Citations. A heading in bold, cited as being in a docs file or CLAUDE.md, in the forms the
// repo writes them: `**X** in docs/….md` (or under, from, of), `docs/….md's **X**`,
// `(docs/….md, **X**)` and `docs/….md — **X**`, the file bare, in backticks or a link; and in a
// C# comment, `<b>X</b> in <c>docs/….md</c>`. Italics are a looser reference and are not read.
// An example of a form names `docs/….md`, as these do, which no scan reads as a file.

const DOC = String.raw`docs/[\w/.-]+\.md|CLAUDE\.md`;
const FILE = String.raw`(?:<c>(?<c>${DOC})</c>|\[\`?(?<l>${DOC})\`?\]\([^)]*\)|\`?(?<p>${DOC})\`?)`;
const BOLD = String.raw`(?:\*\*(?<md>[^*]+?)\*\*|<b>(?<b>[^<]+?)</b>)`;
const FORMS = [
  new RegExp(String.raw`${BOLD},? (?:in|under|from|of) ${FILE}`, 'g'),
  new RegExp(String.raw`${FILE}'s ${BOLD}`, 'g'),
  new RegExp(String.raw`${FILE}, ${BOLD}`, 'g'),
  new RegExp(String.raw`${FILE} — ${BOLD}`, 'g'),
];

/**
 * Every tracked file a heading can be cited from, but the archive. Its sections cite the docs as
 * they stood the day each was written, and the archive is never edited to follow them.
 */
const SOURCES = tracked.filter(
  (file) =>
    /\.(md|ts|tsx|mjs|cs|css|html|props|http|csproj|ya?ml)$|(^|\/)(Caddyfile|Dockerfile)$/.test(file) &&
    file !== 'docs/plans/games-board-next.md',
);

const words = (text: string) => text.replace(/\s+/g, ' ').trim();

/** A source as one line: a citation can break across lines, and in code across comment leaders. */
const flatten = (source: string) => read(source).replace(/\n[ \t]*(?:\/\/\/?|\*(?=\s)|#+(?=\s))?[ \t]*/g, ' ');

/** A doc's headings and bold lead-ins: a bold run opening a line, a list item, a quote or a cell. */
const sections = new Map<string, string[]>();
function sectionsOf(doc: string): string[] {
  const known = sections.get(doc);
  if (known) return known;
  const text = read(doc);
  const found = [
    ...[...text.matchAll(/^#{1,6} (.+)$/gm)].map(([, heading = '']) => heading),
    ...[...text.matchAll(/^[ \t]*(?:[-*>] |\d+\. )?\*\*([^*]+?)\*\*/gm)].map(([, bold = '']) => bold),
    ...[...text.matchAll(/\| \*\*([^*]+?)\*\*/g)].map(([, bold = '']) => bold),
  ].map(words);
  sections.set(doc, found);
  return found;
}

/** A section is named by its words, or by the words it starts with up to a break in the sense. */
const names = (cited: string, section: string) =>
  section === cited || (section.startsWith(cited) && /^[\s,.:;—(]/.test(section.slice(cited.length)));

function citations() {
  const found: { source: string; doc: string; cited: string }[] = [];
  for (const source of SOURCES) {
    const text = flatten(source);
    for (const form of FORMS) {
      for (const { groups = {} } of text.matchAll(form)) {
        const doc = groups.c ?? groups.l ?? groups.p ?? '';
        found.push({ source, doc, cited: words(groups.md ?? groups.b ?? '') });
      }
    }
  }
  return found;
}

describe('a section cited from code or a doc', () => {
  const all = citations();

  it('is found where citations are written', () => {
    // Ninety-six on 10 December 2026. A scan that finds none has stopped reading the forms.
    expect(all.length).toBeGreaterThan(80);
  });

  it('names a heading or a bold lead-in in the file it names', () => {
    const broken = all
      .filter(({ doc, cited }) => !existsSync(resolve(REPO, doc)) || !sectionsOf(doc).some((s) => names(cited, s)))
      .map(({ source, doc, cited }) => `${source} cites "${cited}" in ${doc}`);

    expect(broken).toEqual([]);
  });
});

// ---------------------------------------------------------------------------------------------
// The rules in .claude/rules. Claude Code loads a rule when a file its `paths` names is read or
// edited, so a rule is where a tripwire meets the file its mistake would be typed in. Both ways a
// rule fails are silent: frontmatter that does not parse loads the rule in every session, as if it
// had no paths, and a glob that matches nothing loads it never.

const RULES = tracked.filter((file) => /^\.claude\/rules\/.+\.md$/.test(file));

/** A rule's globs, written the one way this repo writes them: a YAML list of quoted strings. */
function globsOf(rule: string): string[] | undefined {
  const front = /^---\n(paths:\n(?: {2}- "[^"\n]+"\n)+)---\n/.exec(read(rule));
  return front?.[1]
    ?.split('\n')
    .slice(1)
    .filter(Boolean)
    .map((line) => line.slice('  - "'.length, -1));
}

describe('a rule in .claude/rules', () => {
  it('is there for every area the map sends a reader to', () => {
    // Nineteen on 10 December 2026: each map row with paths, and testing, contracts and a hobby.
    expect(RULES.length).toBeGreaterThanOrEqual(19);
  });

  it.each(RULES)('%s scopes itself with a list of paths', (rule) => {
    expect(globsOf(rule)?.length).toBeGreaterThan(0);
  });

  it.each(RULES)('%s names only files there are', (rule) => {
    for (const glob of globsOf(rule) ?? []) expect(tracked.some((file) => matchesGlob(file, glob)), glob).toBe(true);
  });

  it.each(RULES)('%s sends its reader to docs there are', (rule) => {
    const named = [...read(rule).matchAll(/docs\/[\w/.-]+\.md/g)].map(([doc]) => doc);

    expect(named.length).toBeGreaterThan(0);
    for (const doc of named) expect(existsSync(resolve(REPO, doc)), doc).toBe(true);
  });
});
