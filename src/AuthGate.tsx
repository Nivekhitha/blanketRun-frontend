import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Amplify } from 'aws-amplify';
import { fetchAuthSession, signIn, signOut } from 'aws-amplify/auth';
import { ArrowRight } from 'lucide-react';
import { setApiSession } from './api';
import type { CognitoUser, UserRole } from './types';

const userPoolId = import.meta.env.VITE_USER_POOL_ID;
const userPoolClientId = import.meta.env.VITE_USER_POOL_CLIENT_ID;
const awsRegion = import.meta.env.VITE_AWS_REGION;

const authConfigError = !userPoolId || !userPoolClientId || !awsRegion
  ? 'Cognito is not configured. Set VITE_AWS_REGION, VITE_USER_POOL_ID, and VITE_USER_POOL_CLIENT_ID.'
  : !userPoolId.startsWith(`${awsRegion}_`)
    ? 'VITE_AWS_REGION does not match VITE_USER_POOL_ID.'
    : null;

if (!authConfigError) {
  Amplify.configure({
    Auth: {
      Cognito: {
        userPoolId,
        userPoolClientId,
      },
    },
  });
}

const NO_ROLE_MESSAGE =
  'No role assigned. Ask an administrator to add the coordinator or volunteer group to your account.';

interface AuthGateProps {
  children: (session: { user: CognitoUser; signOut: () => void }) => ReactNode;
}

interface AuthenticatedIdentity {
  user: CognitoUser;
  idToken: string;
}

function roleFromGroups(groupsClaim: unknown): UserRole | null {
  const groups =
    typeof groupsClaim === 'string'
      ? [groupsClaim]
      : Array.isArray(groupsClaim)
        ? groupsClaim.filter((group): group is string => typeof group === 'string')
        : [];
  if (groups.includes('coordinator')) return 'coordinator';
  if (groups.includes('volunteer')) return 'volunteer';
  return null;
}

async function getAuthenticatedIdentity(): Promise<AuthenticatedIdentity | null> {
  const session = await fetchAuthSession();
  const idToken = session.tokens?.idToken;
  if (!idToken) return null;

  const payload = idToken.payload;
  const role = roleFromGroups(payload['cognito:groups']);
  if (!role) {
    try {
      await signOut();
    } catch {
      throw new Error(`${NO_ROLE_MESSAGE} Sign out manually before trying again.`);
    }
    throw new Error(NO_ROLE_MESSAGE);
  }

  const sub = payload.sub;
  const email = payload.email;
  if (typeof sub !== 'string' || typeof email !== 'string') {
    try {
      await signOut();
    } catch {
      throw new Error('Your account is missing required identity claims. Sign out manually.');
    }
    throw new Error('Your account is missing its email or Cognito sub claim.');
  }

  return {
    user: { sub, email, role },
    idToken: idToken.toString(),
  };
}

function authErrorMessage(error: unknown, context: 'sign-in' | 'restore' | 'sign-out'): string {
  const errorName =
    typeof error === 'object' && error !== null && 'name' in error
      ? String(error.name)
      : '';
  const message = error instanceof Error ? error.message : '';

  if (
    context === 'sign-in' &&
    ['NotAuthorizedException', 'UserNotFoundException'].includes(errorName)
  ) {
    return 'Incorrect username or password.';
  }
  if (
    error instanceof TypeError ||
    /network|fetch|connection|timeout/i.test(`${errorName} ${message}`)
  ) {
    return 'Unable to connect to sign in. Check your internet connection and try again.';
  }
  if (message) return message;
  if (context === 'restore') return 'Could not restore your sign-in session. Please sign in again.';
  if (context === 'sign-out') return 'Could not sign out. Please try again.';
  return 'Sign in failed. Please try again.';
}

export function AuthGate({ children }: AuthGateProps) {
  const [user, setUser] = useState<CognitoUser | null>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(authConfigError);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    let active = true;
    if (authConfigError) {
      setAuthReady(true);
      return () => {
        active = false;
      };
    }

    async function restoreSession() {
      try {
        const identity = await getAuthenticatedIdentity();
        if (!active) return;
        if (identity) {
          setApiSession(identity.idToken);
          setUser(identity.user);
        } else {
          setApiSession(null);
        }
      } catch (restoreError) {
        if (active) {
          setApiSession(null);
          setError(authErrorMessage(restoreError, 'restore'));
        }
      } finally {
        if (active) setAuthReady(true);
      }
    }

    void restoreSession();
    return () => {
      active = false;
    };
  }, []);

  async function handleSignIn(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSigningIn(true);

    try {
      const result = await signIn({
        username: username.trim(),
        password,
        options: { authFlowType: 'USER_PASSWORD_AUTH' },
      });
      if (!result.isSignedIn) {
        setError('Additional sign-in verification is required but is not supported here.');
        return;
      }

      const identity = await getAuthenticatedIdentity();
      if (!identity) {
        throw new Error('Sign-in completed without an ID token. Please try again.');
      }
      setApiSession(identity.idToken);
      setUser(identity.user);
      setPassword('');
    } catch (signInError) {
      setApiSession(null);
      setError(authErrorMessage(signInError, 'sign-in'));
    } finally {
      setSigningIn(false);
    }
  }

  async function completeSignOut() {
    setSigningOut(true);
    setError(null);
    try {
      await signOut();
      setApiSession(null);
      setUser(null);
      setPassword('');
    } catch (signOutError) {
      setApiSession(null);
      setUser(null);
      setError(authErrorMessage(signOutError, 'sign-out'));
    } finally {
      setSigningOut(false);
    }
  }

  if (user) {
    return <>{children({ user, signOut: () => void completeSignOut() })}</>;
  }

  return (
    <div className="min-h-screen w-full bg-[var(--canvas)] text-[var(--ink)] flex flex-col">
      <header className="w-full max-w-5xl mx-auto px-6 py-6 flex items-center justify-between">
        <span className="font-display text-xl font-semibold tracking-tight text-[var(--ink)] whitespace-nowrap">
          Blanket Run
        </span>
        <span className="text-xs font-medium text-[var(--ink-muted)] whitespace-nowrap">
          Chennai Winter Relief
        </span>
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto px-6 py-8 md:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        <div className="lg:col-span-7 space-y-6">
          <div className="space-y-4">
            <h1
              className="font-display text-[clamp(2.15rem,4vw,3.1rem)] leading-[1.08] font-semibold tracking-[-0.025em] text-[var(--ink)]"
              style={{ textWrap: 'balance' }}
            >
              Quiet, clear blanket dispatch across Chennai.
            </h1>
            <p className="text-base leading-relaxed text-[var(--ink-secondary)] max-w-[54ch]">
              Map active supply depots and overnight shelter needs from Tambaram to Adyar, assign quantities without overselling stock, and hand off pickups between volunteers in real time.
            </p>
          </div>

          <div className="pt-4 border-t border-[var(--border)] flex flex-wrap gap-x-8 gap-y-4 text-sm text-[var(--ink-secondary)]">
            <div className="flex items-center gap-3">
              <svg width="24" height="24" viewBox="0 0 28 28" aria-hidden="true">
                <circle cx="14" cy="14" r="11" fill="#0F5C5C" />
                <path
                  d="M14 9v10M9 14h10"
                  stroke="#FAF8F4"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
              </svg>
              <span>Supply point · teal circle</span>
            </div>
            <div className="flex items-center gap-3">
              <svg width="24" height="24" viewBox="0 0 28 28" aria-hidden="true">
                <polygon
                  points="14,3 25.5,24 2.5,24"
                  fill="#FAF8F4"
                  stroke="#C97E0A"
                  strokeWidth="2.6"
                  strokeLinejoin="round"
                />
                <path
                  d="M14 10v6.5"
                  stroke="#8F5500"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
                <circle cx="14" cy="20" r="1.4" fill="#8F5500" />
              </svg>
              <span>Need point · marigold triangle</span>
            </div>
          </div>
        </div>

        <section
          aria-label="Sign in"
          className="lg:col-span-5 bg-[var(--surface)] border border-[var(--border)] rounded-[10px] p-6 sm:p-8 space-y-6"
        >
          <div className="space-y-1.5">
            <h2 className="font-display text-xl font-semibold text-[var(--ink)]">
              Open dispatch board
            </h2>
            <p className="text-sm text-[var(--ink-secondary)]">
              Sign in with your Cognito account to continue.
            </p>
          </div>

          <form onSubmit={(event) => void handleSignIn(event)} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="cognito-username" className="block text-xs font-medium text-[var(--ink)]">
                Username or email
              </label>
              <input
                id="cognito-username"
                type="text"
                autoComplete="username"
                required
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                className="w-full min-h-[42px] px-3 py-2 rounded-[6px] border border-[var(--border-strong)] bg-[var(--canvas)] text-sm text-[var(--ink)]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="cognito-password" className="block text-xs font-medium text-[var(--ink)]">
                Password
              </label>
              <input
                id="cognito-password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="w-full min-h-[42px] px-3 py-2 rounded-[6px] border border-[var(--border-strong)] bg-[var(--canvas)] text-sm text-[var(--ink)]"
              />
            </div>

            {error && (
              <p
                role="alert"
                className="text-sm text-[var(--danger)] leading-relaxed"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={!authReady || signingIn || signingOut || Boolean(authConfigError)}
              className="w-full min-h-[44px] px-4 py-2 rounded-[6px] bg-[var(--primary)] text-white text-sm font-medium hover:bg-[var(--primary-hover)] disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <span>{signingIn ? 'Signing in…' : 'Sign in'}</span>
              {!signingIn && <ArrowRight className="w-4 h-4" aria-hidden="true" />}
            </button>
          </form>

          <p className="text-xs text-[var(--ink-muted)] pt-2 border-t border-[var(--border)] leading-relaxed">
            Your account must belong to the coordinator or volunteer Cognito group.
          </p>
        </section>
      </main>
    </div>
  );
}
