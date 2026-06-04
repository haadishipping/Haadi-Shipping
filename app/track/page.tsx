'use client';

import { useState } from 'react';

export default function PublicTrack() {
  const [number, setNumber] = useState('');
  const [result, setResult] = useState<string | null>(null);

  const lookup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!number) return;
    // Placeholder until backend + public RPC is wired
    setResult(`Shipment ${number.toUpperCase()} — Status lookup will be live once the database is connected.`);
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

      <p className="mt-8 text-xs text-neutral-500">Coming soon: status timeline, container number, vessel, ETA.</p>
    </div>
  );
}
