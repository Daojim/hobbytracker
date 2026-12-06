import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useSelection } from './useSelection';

/**
 * A selection of rows by id, with Shift for a run: #32's queue's, lifted out of `QueueList` for
 * #37's board to share. The queue's own cases in `QueuePage.test.tsx` and `queue.spec.ts` hold it
 * where it is used; these hold the rule itself.
 */

const NAMES: Record<number, string> = { 1: 'Celeste', 2: 'Hades', 3: 'Tunic', 4: 'Hollow Knight' };

/** Four boxes as a list draws them, each pressing the hook, and the selection read back. */
function Boxes({ ids }: { ids: readonly number[] }) {
  const selection = useSelection();

  return (
    <>
      {ids.map((id) => (
        <input
          key={id}
          type="checkbox"
          aria-label={`Select ${NAMES[id]}`}
          checked={selection.selected.has(id)}
          onKeyDown={selection.onKeyDown}
          onChange={(event) => selection.toggle(id, ids, event)}
        />
      ))}
      <button type="button" onClick={() => selection.set(new Set(ids))}>
        Select all
      </button>
      <button type="button" onClick={() => selection.clear()}>
        Clear
      </button>
    </>
  );
}

const box = (id: number) => screen.getByRole('checkbox', { name: `Select ${NAMES[id]}` });

/** Which boxes are ticked, by id, in the list's order. */
const ticked = (ids: readonly number[]) =>
  ids.filter((id) => (box(id) as HTMLInputElement).checked);

describe('useSelection', () => {
  it('ticks a box pressed, and unticks it pressed again', async () => {
    const user = userEvent.setup();
    render(<Boxes ids={[1, 2, 3, 4]} />);

    await user.click(box(2));
    expect(ticked([1, 2, 3, 4])).toEqual([2]);

    await user.click(box(2));
    expect(ticked([1, 2, 3, 4])).toEqual([]);
  });

  it('ticks the run from the last box pressed with Shift, either way down the list', async () => {
    const user = userEvent.setup();
    render(<Boxes ids={[1, 2, 3, 4]} />);

    await user.click(box(4));
    await user.keyboard('{Shift>}');
    await user.click(box(2));
    await user.keyboard('{/Shift}');

    expect(ticked([1, 2, 3, 4])).toEqual([2, 3, 4]);
  });

  it('sets a run as the box pressed is set, so Shift unticks a run too', async () => {
    const user = userEvent.setup();
    render(<Boxes ids={[1, 2, 3, 4]} />);

    await user.click(screen.getByRole('button', { name: 'Select all' }));
    await user.click(box(2));
    await user.keyboard('{Shift>}');
    await user.click(box(4));
    await user.keyboard('{/Shift}');

    expect(ticked([1, 2, 3, 4])).toEqual([1]);
  });

  it('ticks the one box alone with Shift when none was pressed before', async () => {
    const user = userEvent.setup();
    render(<Boxes ids={[1, 2, 3, 4]} />);

    await user.keyboard('{Shift>}');
    await user.click(box(3));
    await user.keyboard('{/Shift}');

    expect(ticked([1, 2, 3, 4])).toEqual([3]);
  });

  it('reads Shift from the key when the click a Space makes carries none, as Firefox’s does', () => {
    // Chromium's click from Shift+Space carries the Shift key and Firefox's carries none,
    // measured at #32's build. The key itself says so, and the change that follows reads it.
    render(<Boxes ids={[1, 2, 3, 4]} />);

    fireEvent.click(box(1));
    fireEvent.keyDown(box(3), { key: ' ', shiftKey: true });
    fireEvent.click(box(3), { shiftKey: false });

    expect(ticked([1, 2, 3, 4])).toEqual([1, 2, 3]);
  });

  it('reads Shift from the key once, so the next press is a press of one', () => {
    render(<Boxes ids={[1, 2, 3, 4]} />);

    fireEvent.click(box(1));
    fireEvent.keyDown(box(2), { key: ' ', shiftKey: true });
    fireEvent.click(box(2), { shiftKey: false });
    fireEvent.click(box(4), { shiftKey: false });

    expect(ticked([1, 2, 3, 4])).toEqual([1, 2, 4]);
  });

  it('ticks one box alone with Shift once the last one pressed has left the list', () => {
    // Pressed mid-list rather than at its end: a run from nowhere, sliced from -1, would land on
    // the last box by chance and pass.
    const { rerender } = render(<Boxes ids={[1, 2, 3, 4]} />);

    fireEvent.click(box(2));
    rerender(<Boxes ids={[1, 3, 4]} />);
    fireEvent.click(box(3), { shiftKey: true });

    expect(ticked([1, 3, 4])).toEqual([3]);
  });

  it('empties on clear and forgets the last box pressed', () => {
    render(<Boxes ids={[1, 2, 3, 4]} />);

    fireEvent.click(box(1));
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    fireEvent.click(box(3), { shiftKey: true });

    expect(ticked([1, 2, 3, 4])).toEqual([3]);
  });
});
