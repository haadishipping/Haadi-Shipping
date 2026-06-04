'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { subscribeShipperForUpdates } from '@/lib/actions/shipments';

export default function PublicSubscribePage() {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function onSubmit(formData: FormData) {
    setError(null);
    setInfo(null);

    startTransition(async () => {
      const res = await subscribeShipperForUpdates(formData);
      if (res?.error) {
        setError(res.error);
      } else if (res?.checkoutUrl) {
        // Redirect to Stripe Checkout
        window.location.href = res.checkoutUrl;
      }
    });
  }

  return (
    <div className="max-w-lg mx-auto px-6 py-16">
      <div className="mb-8">
        <Link href="/" className="font-semibold tracking-tighter">Haadi Shipping</Link>
        <h1 className="text-3xl font-semibold tracking-tight mt-2">Get shipment updates by email + SMS</h1>
        <p className="mt-2 text-sm text-neutral-600">
          Pay-per-day premium updates ($0.50 per shipment per day). Natural AI-written messages.
          No spam. Cancel anytime.
        </p>
      </div>

      <form action={onSubmit} className="space-y-4 rounded-2xl border bg-white p-8">
        <div>
          <label className="text-sm font-medium block mb-1" htmlFor="reference_number">Shipment reference number</label>
          <input name="reference_number" required placeholder="HA-2026-0042" className="w-full border rounded-lg px-4 h-11 text-sm" />
        </div>

        <div>
          <label className="text-sm font-medium block mb-1" htmlFor="full_name">Your full name</label>
          <input name="full_name" required placeholder="Aisha Diallo" className="w-full border rounded-lg px-4 h-11 text-sm" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium block mb-1" htmlFor="email">Email address</label>
            <input type="email" name="email" required placeholder="you@family.com" className="w-full border rounded-lg px-4 h-11 text-sm" />
          </div>
          <div>
            <label className="text-sm font-medium block mb-1" htmlFor="phone">Phone number (for SMS)</label>
            <input name="phone" placeholder="+1 415 555 1212" className="w-full border rounded-lg px-4 h-11 text-sm" />
          </div>
        </div>

        <div>
          <label className="text-sm font-medium block mb-1" htmlFor="days">How many days of updates?</label>
          <select name="days" className="w-full border rounded-lg bg-white px-4 h-11 text-sm" defaultValue="7">
            <option value="3">3 days (~$1.50 / shipment)</option>
            <option value="7">7 days (~$3.50 / shipment)</option>
            <option value="14">14 days (~$7)</option>
            <option value="30">30 days (~$15)</option>
          </select>
          <p className="text-xs mt-1 text-neutral-500">Exact amount shown at checkout. Charged only once for the selected period.</p>
        </div>

        <button disabled={pending} type="submit" className="w-full mt-2 h-12 rounded-full bg-neutral-950 text-white text-sm font-medium hover:bg-black disabled:opacity-60">
          {pending ? 'Starting checkout…' : 'Subscribe & go to secure checkout →'}
        </button>

        {error && <div className="text-sm border border-red-200 bg-red-50 rounded p-3 text-red-700">{error}</div>}
        {info && <div className="text-sm border border-green-200 bg-green-50 rounded p-3 text-green-700">{info}</div>}
      </form>

      <p className="mt-6 text-center text-xs text-neutral-500">
        Need help finding your reference? <Link href="/contact" className="underline">Contact us</Link>
      </p>
    </div>
  );
}
