'use client';

import { useState } from 'react';
import Link from 'next/link';

export default function PublicTrack() {
  const [number, setNumber] = useState('');
  const [result, setResult] = useState<string | null>(null);

  const lookup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!number) return;
    // On full DB: we can also fetch the current shipment status using a public RPC or read-only view without auth here.
    // For demo we show a helpful hint, then let them subscribe.
    setResult(`Shipment ${number.toUpperCase()} — Status lookup + live AI updates become available after you subscribe.`);
  };

  return (
    <div className="max-w-md mx-auto px-6 py-20">
      <h1 className="text-2xl font-semibold tracking-tight">Track a shipment</h1>
      <p className="mt-2 text-neutral-600 text-sm">Enter your shipment number. No login required.</p>

      <form onSubmit={lookup} className="mt-6 flex gap-2">
        <input
          value={number}
          onChange={(e) => setNumber(e.target.value)}
          placeholder="HA-2026-0042"
          className="flex-1 rounded-lg border px-4 h-11 text-sm"
        />
        <button type="submit" className="h-11 rounded-lg bg-neutral-950 text-white px-6 text-sm">Track</button>
      </form>

      {result && (
        <div className="mt-6 rounded-xl border bg-neutral-50 p-4 text-sm text-neutral-700">{result}</div>
      )}

      {/* Prominent PUBLIC shipper update subscription marketing form link per the requirement */}
      <div className="mt-12 rounded-2xl border p-6 bg-white">
        <div className="font-medium mb-2 tracking-tight">Receive SMS + email updates</div>
        <p className="text-sm text-neutral-600 mb-3">
          Get conversational AI-written progress messages for this shipment (not vague templates).
        </p>
        <Link
          href="/subscribe"
          className="inline-flex rounded-full bg-neutral-950 px-5 h-10 items-center text-sm text-white"
        >
          Subscribe for updates — $0.50 / shipment / day →
        </Link>
        <div className="mt-2 text-xs text-neutral-500">You pay only when your shipment is active. Cancel in one click anytime.</div>
      </div>
    </div>
  );
}
