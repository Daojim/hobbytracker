/**
 * A list said aloud: "a", "a and b", "a, b and c". No serial comma, as the app's lists go.
 *
 * Lifted out of the account's warning when the sign-in page wanted it a third time (#34): the
 * warning names a person's boards with it, the panel that makes a theme of your own what is hard
 * to read, and the sign-in page the boards that are built.
 */
export function spoken(items: readonly string[]): string {
  return items.length <= 1
    ? items.join('')
    : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;
}
