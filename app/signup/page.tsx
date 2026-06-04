'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { signUpCustomer } from '@/lib/auth/actions';

export default function SignupPage() {
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  async function handleSubmit(formData: FormData) {
    setError(null);
    setSuccess(null);

    startTransition(async () => {
      const result = await signUpCustomer(formData);
      if (result?.error) {
        setError(result.error);
      } else if (result?.success) {
        setSuccess(result.success);
      }
    });
  }

  return (
    <div className="min-h-[80vh] flex items-center justify-center bg-neutral-50 px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <Link href="/" className="inline-block font-semibold tracking-tighter text-2xl mb-2">Haadi Shipping</Link>
          <h1 className="text-3xl font-semibold tracking-tight">Create your customer account</h1>
          <p className="mt-2 text-sm text-neutral-600">Shippers and owners — staff accounts are invited by admins.</p>
        </div>

        <div className="rounded-2xl border bg-white p-8 shadow-sm">
          <form action={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1.5" htmlFor="name">Full name</label>
              <input
                id="name"
                name="name"
                type="text"
                required
                autoComplete="name"
                className="w-full rounded-lg border border-neutral-300 px-4 py-3 text-sm placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-950"
                placeholder="Jane Doe"
                disabled={isPending}
              />
            </div>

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
              <label className="block text-sm font-medium mb-1.5" htmlFor="password">Password</label>
              <input
                id="password"
                name="password"
                type="password"
                required
                autoComplete="new-password"
                minLength={6}
                className="w-full rounded-lg border border-neutral-300 px-4 py-3 text-sm placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-950"
                placeholder="At least 6 characters"
                disabled={isPending}
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5" htmlFor="confirmPassword">Confirm password</label>
              <input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                required
                autoComplete="new-password"
                className="w-full rounded-lg border border-neutral-300 px-4 py-3 text-sm placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-950"
                placeholder="Repeat password"
                disabled={isPending}
              />
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="mt-2 w-full rounded-full bg-neutral-950 py-3 text-sm font-medium text-white transition hover:bg-black disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isPending ? 'Creating account...' : 'Create account'}
            </button>
          </form>

          {error && (
            <div className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700" role="alert">
              {error}
            </div>
          )}

          {success && (
            <div className="mt-4 rounded-md border border-green-200 bg-green-50 px-3 py-2.5 text-sm text-green-700" role="status">
              {success}
            </div>
          )}

          <p className="mt-6 text-center text-sm text-neutral-600">
            Already have an account?{' '}
            <Link href="/login" className="font-medium text-neutral-950 underline-offset-4 hover:underline">
              Log in
            </Link>
          </p>
        </div>

        <p className="mt-4 text-center text-xs text-neutral-500">
          By creating an account you agree to our terms and privacy policy.
        </p>
      </div>
    </div>
  );
}
