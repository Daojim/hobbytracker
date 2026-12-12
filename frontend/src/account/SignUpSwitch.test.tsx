import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { SignUpSwitch } from './SignUpSwitch';
import { signUpKey, signUpOpenKey } from '../api/signUp';
import { renderWithProviders } from '../test/render';
import { server } from '../test/server';
import { CLOSED, CLOSES_AT, OPENED, signUpServer } from '../test/signUp';

/**
 * The admin's switch for sign-up, as Settings draws it. That nobody else is shown it is
 * `SettingsMenu.test.tsx`'s to hold.
 */
describe('SignUpSwitch', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(OPENED);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  const answer = (name: 'Closed' | 'Open') => screen.findByRole('radio', { name });
  const press = async (name: 'Closed' | 'Open') => userEvent.click(await answer(name));

  const WHAT_OPENING_DOES = 'Open, it closes itself after one new account, or a day.';
  const UNTIL_TOMORROW = 'Open until tomorrow at 3:41 PM, or the next new account.';

  it('says it is closed, and what opening it does', async () => {
    signUpServer();
    renderWithProviders(<SignUpSwitch />);

    expect(await answer('Closed')).toBeChecked();
    expect(await answer('Open')).not.toBeChecked();
    expect(screen.getByRole('radiogroup', { name: 'Sign-up' })).toHaveAccessibleDescription(
      WHAT_OPENING_DOES,
    );
    expect(screen.queryByRole('button', { name: 'Copy the address' })).not.toBeInTheDocument();
  });

  it('draws nothing until it knows, rather than a guess that would flip', () => {
    signUpServer();
    const { container } = renderWithProviders(<SignUpSwitch />);

    expect(container).toBeEmptyDOMElement();
  });

  it('opens on a press, with nothing asked, and says when it closes', async () => {
    const admin = signUpServer();
    renderWithProviders(<SignUpSwitch />);

    await press('Open');

    expect(await screen.findByText(UNTIL_TOMORROW)).toBeInTheDocument();
    expect(await answer('Open')).toBeChecked();
    expect(screen.queryByText(WHAT_OPENING_DOES)).not.toBeInTheDocument();
    expect(admin.asked).toEqual(['GET', 'PUT']);
  });

  it('says today once it closes today', async () => {
    // Opened yesterday afternoon and looked at the next morning.
    vi.setSystemTime(new Date('2026-12-13T09:00:00-05:00'));
    signUpServer({ ...CLOSED, open: true, closesAt: CLOSES_AT });
    renderWithProviders(<SignUpSwitch />);

    expect(
      await screen.findByText('Open until today at 3:41 PM, or the next new account.'),
    ).toBeInTheDocument();
  });

  it('reads the day it closes here, not in UTC', async () => {
    // 11:30 at night in New York is already the day after in UTC, where a day's opening would
    // close the day after tomorrow.
    vi.setSystemTime(new Date('2026-12-12T23:30:00-05:00'));
    signUpServer({ ...CLOSED, open: true, closesAt: '2026-12-14T04:30:00+00:00' });
    renderWithProviders(<SignUpSwitch />);

    expect(
      await screen.findByText('Open until tomorrow at 11:30 PM, or the next new account.'),
    ).toBeInTheDocument();
  });

  it('closes on a press', async () => {
    const admin = signUpServer({ ...CLOSED, open: true, closesAt: CLOSES_AT });
    renderWithProviders(<SignUpSwitch />);

    await press('Closed');

    expect(await screen.findByText(WHAT_OPENING_DOES)).toBeInTheDocument();
    expect(await answer('Closed')).toBeChecked();
    expect(admin.asked).toEqual(['GET', 'DELETE']);
  });

  it('does nothing on a press of the answer it already has', async () => {
    const admin = signUpServer();
    renderWithProviders(<SignUpSwitch />);

    await press('Closed');

    expect(admin.asked).toEqual(['GET']);
  });

  it('shows the answer pressed while it is on its way, and takes no second press', async () => {
    const admin = signUpServer(CLOSED, { delayMs: 200 });
    renderWithProviders(<SignUpSwitch />);

    await press('Open');
    expect(await answer('Open')).toBeChecked();

    await press('Closed');
    await press('Open');

    expect(await screen.findByText(UNTIL_TOMORROW)).toBeInTheDocument();
    expect(admin.asked).toEqual(['GET', 'PUT']);
  });

  it('names the newest account while it is closed, so you can see who came in', async () => {
    signUpServer({
      ...CLOSED,
      newest: { displayName: 'Dana Reyes', createdAt: '2026-12-12T21:00:00+00:00' },
    });
    renderWithProviders(<SignUpSwitch />);

    expect(await screen.findByText('Newest account: Dana Reyes, Dec 12, 2026.')).toBeInTheDocument();

    // While it is open the line is about the opening, and nobody has come through it yet.
    await press('Open');
    await screen.findByText(UNTIL_TOMORROW);
    expect(screen.queryByText(/^Newest account/)).not.toBeInTheDocument();
  });

  it('names nobody when there is no account but yours', async () => {
    signUpServer();
    renderWithProviders(<SignUpSwitch />);

    await answer('Closed');
    expect(screen.queryByText(/^Newest account/)).not.toBeInTheDocument();
  });

  it('shows who came in when closing it finds it closed already', async () => {
    // A friend signed up while Settings was open, and closed it behind them. Every press answers
    // the state it leaves, so the one on Closed says so rather than only that it is closed.
    const admin = signUpServer({ ...CLOSED, open: true, closesAt: CLOSES_AT });
    renderWithProviders(<SignUpSwitch />);
    await answer('Open');

    admin.becomes({
      ...CLOSED,
      newest: { displayName: 'Dana Reyes', createdAt: '2026-12-12T21:00:00+00:00' },
    });
    await press('Closed');

    expect(await screen.findByText(/^Newest account: Dana Reyes/)).toBeInTheDocument();
  });

  it('asks afresh each time Settings opens, whatever was kept', async () => {
    // It is the one thing in Settings that somebody else changes: opened for a friend, then looked
    // at again a moment later. The app keeps an answer for 30 seconds and the test client for
    // nought, so this one is told to keep it.
    const admin = signUpServer({ ...CLOSED, open: true, closesAt: CLOSES_AT });
    const { queryClient, unmount, rerender } = renderWithProviders(<SignUpSwitch key="first" />, {
      keepsCache: true,
    });
    queryClient.setDefaultOptions({ queries: { staleTime: 30_000, retry: false } });
    await screen.findByText(UNTIL_TOMORROW);

    admin.becomes(CLOSED);
    rerender(<SignUpSwitch key="second" />);

    expect(await screen.findByText(WHAT_OPENING_DOES)).toBeInTheDocument();
    unmount();
  });

  it('is not put back by a read that was asked before the press and answers after it', async () => {
    // Settings opened again draws what it kept and asks afresh, so a quick press on Open can land
    // with that read still on its way, carrying the answer from before.
    const { asked } = signUpServer();
    let answerTheRead = () => {};
    const held = new Promise<void>((resolve) => {
      answerTheRead = resolve;
    });
    server.use(
      http.get('/api/sign-up', async () => {
        await held;
        return HttpResponse.json(CLOSED);
      }),
    );
    const { queryClient } = renderWithProviders(<SignUpSwitch key="waiting" />, { keepsCache: true });
    act(() => {
      queryClient.setQueryData(signUpKey, CLOSED);
    });

    await press('Open');
    await screen.findByText(UNTIL_TOMORROW);
    answerTheRead();
    await waitFor(() => expect(queryClient.isFetching()).toBe(0));
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50));
    });

    expect(asked).toEqual(['PUT']);
    expect(await answer('Open')).toBeChecked();
    expect(screen.getByText(UNTIL_TOMORROW)).toBeInTheDocument();
  });

  it('tells the rest of the app what a press left', async () => {
    // The delete's warning, in the same dialog, says whether you could start another account.
    signUpServer();
    const { queryClient } = renderWithProviders(<SignUpSwitch />, { keepsCache: true });

    await press('Open');
    await screen.findByText(UNTIL_TOMORROW);

    expect(queryClient.getQueryData(signUpOpenKey)).toEqual({ open: true });
  });

  it('says so when it could not open, and goes back to what it is', async () => {
    const admin = signUpServer();
    admin.fails();
    renderWithProviders(<SignUpSwitch />);

    await press('Open');

    expect(await screen.findByRole('alert')).toHaveTextContent('Couldn’t open sign-up. Try again.');
    expect(await answer('Closed')).toBeChecked();

    // And the line goes once a press works.
    admin.fails(false);
    await press('Open');
    await screen.findByText(UNTIL_TOMORROW);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('says so when it could not close', async () => {
    const admin = signUpServer({ ...CLOSED, open: true, closesAt: CLOSES_AT });
    admin.fails();
    renderWithProviders(<SignUpSwitch />);

    await press('Closed');

    expect(await screen.findByRole('alert')).toHaveTextContent('Couldn’t close sign-up. Try again.');
    expect(await answer('Open')).toBeChecked();
  });

  it('copies the address to send, which an installed app has no bar to copy from', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } });
    signUpServer({ ...CLOSED, open: true, closesAt: CLOSES_AT });
    renderWithProviders(<SignUpSwitch />);

    await userEvent.click(await screen.findByRole('button', { name: 'Copy the address' }));

    expect(writeText).toHaveBeenCalledExactlyOnceWith(window.location.origin);
    expect(await screen.findByRole('button', { name: 'Copied' })).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Copy the address' })).toBeInTheDocument(),
      { timeout: 4000 },
    );
  });

  it('shows the address to copy by hand when the browser will not', async () => {
    vi.stubGlobal('navigator', {
      ...navigator,
      clipboard: { writeText: vi.fn().mockRejectedValue(new Error('refused')) },
    });
    signUpServer({ ...CLOSED, open: true, closesAt: CLOSES_AT });
    renderWithProviders(<SignUpSwitch />);

    await userEvent.click(await screen.findByRole('button', { name: 'Copy the address' }));

    expect(await screen.findByText(window.location.origin)).toBeInTheDocument();
  });

  it('says it is open to everyone, with no switch, where the server’s setting holds it open', async () => {
    // A press could not close it, so there is nothing to press.
    signUpServer({ ...CLOSED, open: true });
    renderWithProviders(<SignUpSwitch />);

    expect(await screen.findByText('Open to everyone')).toBeInTheDocument();
    expect(
      screen.getByText('The server’s own setting holds it open, so it isn’t closed from here.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
  });
});
