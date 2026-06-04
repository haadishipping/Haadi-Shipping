'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { signIn } from '@/lib/auth/actions';

export default function LoginPage() {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  async function handleSubmit(formData: FormData) {
    setError(null);

    startTransition(async () => {
      const result = await signIn(formData);
      if (result?.error) {
        setError(result.error);
      }
      // On success the server action handles the role-aware redirect
    });
  }

  return (
    <div className="min-h-[80vh] flex items-center justify-center bg-neutral-50 px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <Link href="/" className="inline-block font-semibold tracking-tighter text-2xl mb-2">Haadi Shipping</Link>
          <h1 className="text-3xl font-semibold tracking-tight">Welcome back</h1>
          <p className="mt-2 text-sm text-neutral-600">Log in to your account.</p>
        </div>

        <div className="rounded-2xl border bg-white p-8 shadow-sm">
          <form action={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1.5" htmlFor="email">Email</label>
              <input
                id="email"
                name="email"
                type="email"
                required
                autoComplete="email"
                className="w-full rounded-lg border border-neutral-300 px-4 py-3 text-sm placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-950"
                placeholder="you@example.com"
                disabled={isPending}
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-sm font-medium" htmlFor="password">Password</label>
                <Link href="/forgot-password" className="text-xs text-neutral-600 hover:underline">
                  Forgot password?
                </Link>
              </div>
              <input
                id="password"
                name="password"
                type="password"
                required
                autoComplete="current-password"
                className="w-full rounded-lg border border-neutral-300 px-4 py-3 text-sm placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-950"
                placeholder="••••••••"
                disabled={isPending}
              />
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="mt-2 w-full rounded-full bg-neutral-950 py-3 text-sm font-medium text-white transition hover:bg-black disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isPending ? 'Signing in...' : 'Log in'}
            </button>
          </form>

          {error && (
            <div className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700" role="alert">
              {error}
            </div>
          )}

          <p className="mt-6 text-center text-sm text-neutral-600">
            New shipper?{' '}
            <Link href="/signup" className="font-medium text-neutral-950 underline-offset-4 hover:underline">
              Create a customer account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
