'use client';

import { useEffect, useState, useTransition } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function ResetPasswordPage() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  // Handle the recovery session - listen for event or hash tokens
  useEffect(() => {
    const supabase = createClient();

    // Listen for PASSWORD_RECOVERY
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setReady(true);
      }
    });

    // Fallback: if tokens are in location hash on initial load, exchange manually (common for reset emails)
    // Supabase recovery emails use hash fragment by default in many cases.
    const hash = window.location.hash.substring(1);
    if (hash) {
      const params = new URLSearchParams(hash);
      const access_token = params.get('access_token');
      const refresh_token = params.get('refresh_token');

      if (access_token && refresh_token) {
        supabase.auth.setSession({ access_token, refresh_token }).then(({ error }) => {
          if (!error) {
            setReady(true);
          } else {
            setError('Could not establish recovery session. Please request a new reset link.');
          }
        });
      }
    } else {
      // Try search paramfallback (some redirects use ?code)
      const url = new URL(window.location.href);
      const code = url.searchParams.get('code');
      if (code) {
        (async () => {
          try {
            const { error } = await supabase.auth.exchangeCodeForSession(code);
            if (!error) {
              setReady(true);
            } else {
              setError('Invalid or expired reset link.');
            }
          } catch {
            setError('Failed to process reset link.');
          }
        })();
      }
    }

    // If no immediate trigger but user navigated with link, the auth change usually fires soon.

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  async function handleReset(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const form = e.currentTarget;
    const formData = new FormData(form);
    const newPassword = formData.get('newPassword') as string;
    const confirm = formData.get('confirm') as string;

    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (newPassword !== confirm) {
      setError('Passwords do not match.');
      return;
    }

    startTransition(async () => {
      const supabase = createClient();

      const { error } = await supabase.auth.updateUser({ password: newPassword });

      if (error) {
        setError(error.message || 'Failed to reset password.');
        return;
      }

      setSuccess('Password updated successfully. You can now sign in with your new password.');

      // sign out recovery session and redirect
      await supabase.auth.signOut();

      setTimeout(() => {
        router.push('/login');
      }, 1200);
    });
  }

  return (
    <div className="min-h-[80vh] flex items-center justify-center bg-neutral-50 px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <Link href="/" className="inline-block font-semibold tracking-tighter text-2xl mb-2">Haadi Shipping</Link>
          <h1 className="text-3xl font-semibold tracking-tight">Set a new password</h1>
          <p className="mt-2 text-sm text-neutral-600">Enter your new password below.</p>
        </div>

        <div className="rounded-2xl border bg-white p-8 shadow-sm">
          {!ready && !error && (
            <div className="py-6 text-center text-sm text-neutral-500">
              Verifying recovery link... Please wait or click the link again if it doesn’t load.
            </div>
          )}

          {ready && (
            <form onSubmit={handleReset} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1.5" htmlFor="newPassword">New password</label>
                <input
                  id="newPassword"
                  name="newPassword"
                  type="password"
                  required
                  minLength={6}
                  className="w-full rounded-lg border border-neutral-300 px-4 py-3 text-sm placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-950"
                  placeholder="New password (min 6 chars)"
                  disabled={isPending}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5" htmlFor="confirm">Confirm new password</label>
                <input
                  id="confirm"
                  name="confirm"
                  type="password"
                  required
                  className="w-full rounded-lg border border-neutral-300 px-4 py-3 text-sm placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-950"
                  placeholder="Confirm new password"
                  disabled={isPending}
                />
              </div>

              <button
                type="submit"
                disabled={isPending}
                className="mt-1 w-full rounded-full bg-neutral-950 py-3 text-sm font-medium text-white transition hover:bg-black disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isPending ? 'Updating password...' : 'Update password'}
              </button>
            </form>
          )}

          {error && (
            <div className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">{error}</div>
          )}
          {success && (
            <div className="mt-4 rounded-md border border-green-200 bg-green-50 px-3 py-2.5 text-sm text-green-700">{success}</div>
          )}

          <div className="mt-6 text-center text-sm">
            <Link href="/login" className="text-neutral-600 hover:underline">Back to login</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
