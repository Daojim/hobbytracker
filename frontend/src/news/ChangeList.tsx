import { Fragment } from 'react';
import { formatDayShort } from '../lib/release';
import type { Change } from './changelog';
import { dayOf } from './unseen';

/**
 * Entries of the changelog, in the order given, each its heading, its day and its sentence, the
 * workshop's pick over a picture and over two or three sentences: five at once are 440px in the
 * word's panel this way, where a picture each made them 1,371.
 *
 * The day is written as the board writes one, `Dec 5` and the year once it is not this one, in
 * the order Settings chooses. An entry's day is a day, so it never meets the journal's zone.
 */
export function ChangeList({ changes }: { changes: readonly Change[] }) {
  return (
    <div className="divide-y divide-line-soft">
      {changes.map((change) => (
        <article key={change.slug} className="py-3 first:pt-0 last:pb-0">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="text-sm font-semibold">{change.heading}</h3>
            <time dateTime={dayOf(change)} className="shrink-0 text-xs text-muted">
              {formatDayShort(dayOf(change))}
            </time>
          </div>
          <p className="mt-1 text-sm">
            <Said sentence={change.sentence} />
          </p>
        </article>
      ))}
    </div>
  );
}

/** A sentence with each *control's name* in italics, and its asterisks gone. */
function Said({ sentence }: { sentence: string }) {
  return sentence.split(/(\*[^*]+\*)/).map((part, index) =>
    part.length > 2 && part.startsWith('*') && part.endsWith('*') ? (
      <em key={index}>{part.slice(1, -1)}</em>
    ) : (
      <Fragment key={index}>{part}</Fragment>
    ),
  );
}
