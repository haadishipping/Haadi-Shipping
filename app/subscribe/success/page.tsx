'use client';

import { useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { finalizeSubscriptionPayment } from '@/lib/actions/shipments';

// Force dynamic to satisfy searchParams
export const dynamic = 'force-dynamic';

function SuccessContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get('session_id');
  const subId = searchParams.get('sub');

  const [status, setStatus] = useState<'checking' | 'success' | 'error'>('checking');
  const [message, setMessage] = useState<string>('');

  useEffect(() => {
    async function check() {
      if (!sessionId || !subId) {
        setStatus('error');
        setMessage('Missing payment verification info. Please contact support if you were charged.');
        return;
      }
      const res = await finalizeSubscriptionPayment({ session_id: sessionId, sub: subId });
      if (res.success) {
        setStatus('success');
        setMessage('Your updates are now active. You will receive natural summary messages for the paid days.');
      } else {
        setStatus('error');
        setMessage(res.error || 'Payment not confirmed yet. Try refreshing shortly.');
      }
    }
    check();
  }, [sessionId, subId]);

  return (
    <>
      {status === 'checking' && (
        <div className="mt-10">
          <div className="text-lg font-medium">Confirming your payment and activating updates...</div>
          <div className="text-sm text-neutral-500 mt-2">This page contacts Stripe to verify and activates your SMS + email updates.</div>
        </div>
      )}

      {status === 'success' && (
        <div className="mt-10 rounded-2xl border bg-white p-8">
          <div className="text-4xl mb-3">✅</div>
          <h1 className="text-2xl font-semibold tracking-tight">Updates activated!</h1>
          <p className="mt-2 text-sm text-neutral-600">{message}</p>

          <div className="mt-6 text-sm">
            Track your shipment any time at <Link href="/track" className="underline">Track page</Link>.<br />
            Your first personal update is coming soon.
          </div>

          <Link href="/" className="mt-6 inline-block rounded-full bg-neutral-950 px-6 py-2 text-sm text-white">Return home</Link>
        </div>
      )}

      {status === 'error' && (
        <div className="mt-10 rounded-2xl border border-red-200 bg-red-50 p-8 text-red-700 text-sm">
          {message}<br />
          If you were charged please reach out to billing@haadishipping.com
        </div>
      )}
    </>
  );
}

export default function SubscribeSuccess() {
  return (
    <div className="max-w-md mx-auto px-6 py-20 text-center">
      <Link href="/" className="font-semibold tracking-tighter text-xl">Haadi Shipping</Link>
      <Suspense fallback={<div className="mt-10 text-sm text-neutral-500">Verifying payment…</div>}>
        <SuccessContent />
      </Suspense>
    </div>
  );
}
