import { apiJson } from './client';
import type { SignUp } from './types';

/**
 * Whether somebody new can make an account, as a query key: asked by pages read with nobody
 * signed in, so it is beside the session rather than under it.
 */
export const signUpOpenKey = ['auth', 'sign-up'] as const;

/** The admin's switch, as a query key: the same thing with when it closes, and who came in last. */
export const signUpKey = ['sign-up'] as const;

/** Whether somebody new can make an account. Anybody may ask. */
export function getSignUpOpen(): Promise<{ open: boolean }> {
  return apiJson<{ open: boolean }>('/api/auth/sign-up');
}

/** Sign-up as the admin's switch shows it. A 403 for anybody else, whose Settings never asks. */
export function getSignUp(): Promise<SignUp> {
  return apiJson<SignUp>('/api/sign-up');
}

/** Opens it until the next new account, or for a day. Answers the state it leaves. */
export function openSignUp(): Promise<SignUp> {
  return apiJson<SignUp>('/api/sign-up', { method: 'PUT' });
}

/** Closes it. Answers the state it leaves, which is who came in if somebody already had. */
export function closeSignUp(): Promise<SignUp> {
  return apiJson<SignUp>('/api/sign-up', { method: 'DELETE' });
}
