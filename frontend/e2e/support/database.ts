import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

/**
 * The end-to-end database, which is deliberately not the one you use.
 *
 * These tests truncate between cases, and the development database holds the games you actually
 * logged. Pointing the API at `hobbytracker_e2e` for the duration costs one environment variable
 * and makes it impossible for a test run to delete your backlog.
 */
export const E2E_DATABASE = 'hobbytracker_e2e';

export const CONNECTION_STRING =
  `Host=localhost;Port=5432;Database=${E2E_DATABASE};Username=admin;Password=password`;

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

/** Runs SQL through the docker-compose Postgres, which is the only one there is locally. */
export function psql(sql: string, database = E2E_DATABASE): string {
  return execFileSync(
    'docker',
    ['compose', 'exec', '-T', 'db', 'psql', '-U', 'admin', '-d', database, '-v', 'ON_ERROR_STOP=1', '-tAc', sql],
    { cwd: repoRoot, encoding: 'utf8' },
  ).trim();
}

/**
 * Wipes what the tests write, and nothing else.
 *
 * `hobby_lu` and `source_lu` are left standing on purpose. They are migration-managed reference
 * data whose ids are part of the schema contract — the backend suite tells Respawn to ignore
 * them for the same reason, and wiping them surfaces later as baffling foreign-key failures
 * rather than as an empty table.
 */
export function resetDatabase(): void {
  // notes and status_changes are named rather than left to CASCADE. Postgres reaches both
  // either way through their foreign keys, but saying so keeps this list an honest inventory of
  // what a run destroys.
  //
  // The detail tables are named for the same reason, though CASCADE from media reaches all of
  // them: a list that only mentioned games would read as though the others survived.
  //
  // users and auth_identities go too, so a run starts with nobody signed up. They are not
  // reference data — the lookup tables are — and a leftover account would let one spec's
  // sign-in satisfy the next spec's.
  //
  // board_shares is named for the inventory's sake, as notes are. CASCADE from users reaches it
  // either way, and naming it says in so many words that a run ends every share link.
  //
  // So are note_pictures and note_picture_bytes. Their ids restart with the rest, which a
  // browser that kept a picture for a year would mind, and a spec's browser keeps nothing
  // from one spec to the next.
  //
  // And discover_hides, which CASCADE reaches from users and from media both. Named so a run
  // plainly starts with nothing hidden from Discover. queued_titles likewise (#32): a run starts
  // with nothing queued.
  //
  // sign_up_openings is the one CASCADE would not reach, being nobody's child: an opening left by
  // one spec would let in somebody the next expects to see turned away.
  psql(
    'TRUNCATE note_picture_bytes, note_pictures, notes, status_changes, log_entries, discover_hides, queued_titles, games, movies, tv_seasons, tv_shows, anime, media, board_shares, sign_up_openings, auth_identities, users RESTART IDENTITY CASCADE;',
  );
}
