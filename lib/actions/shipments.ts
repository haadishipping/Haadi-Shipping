'use server';

import { createClient } from '@/lib/supabase/server';
import { requireStaffOrAdmin, getCurrentUser } from '@/lib/auth/actions';
import { computeUpdateSubscriptionAmountCents, createUpdatesCheckoutSession } from '@/lib/payments/stripe';
import { runAiShipmentUpdates } from '@/lib/agent/send-updates';
import { redirect } from 'next/navigation';

/**
 * Public: shipper subscribes (no login required) to updates for a shipment ref.
 * Creates/finds shipper row, shipment row if exists, inserts subscription, creates Stripe checkout for payment, returns url.
 * How it charges: simple estimator days * $0.50 / shipment number-of-subscriptions counted.
 */
export async function subscribeShipperForUpdates(formData: FormData) {
  const supabase = await createClient();

  const ref = ((formData.get('reference_number') as string) || '').trim().toUpperCase();
  const email = ((formData.get('email') as string) || '').trim().toLowerCase();
  const phone = ((formData.get('phone') as string) || '').trim();
  const fullName = ((formData.get('full_name') as string) || '').trim();
  const daysStr = (formData.get('days') as string) || '7';
  const days = Math.max(1, Math.min(60, parseInt(daysStr, 10) || 7));

  if (!ref || !email || !fullName) {
    return { error: 'Shipment number, your name and email are required.' };
  }

  // Upsert/find shipper
  const { data: shipper, error: shipperErr } = await (supabase as any)
    .from('shippers')
    .upsert({ email, phone: phone || null, full_name: fullName }, { onConflict: 'email' })
    .select()
    .single();

  if (shipperErr || !shipper) {
    return { error: shipperErr?.message || 'Could not register you. Try again.' };
  }

  // Find shipment by ref
  const { data: shipment } = await (supabase as any)
    .from('shipments')
    .select('*')
    .eq('reference_number', ref)
    .maybeSingle();

  if (!shipment) {
    return { error: `Shipment ${ref} not found. Double-check the reference number with Haadi.` };
  }

  // Create (or ensure) subscription row
  const { data: sub, error: subErr } = await (supabase as any)
    .from('shipment_subscriptions')
    .upsert(
      {
        shipment_id: shipment.id,
        shipper_id: shipper.id,
        subscription_type: 'per_day',
        is_active: true,
        paid_until: null, // set on successful checkout
        notes: 'registered via public form',
      },
      { onConflict: 'shipment_id,shipper_id' }
    )
    .select()
    .single();

  if (subErr || !sub) {
    return { error: subErr?.message || 'Could not start subscription.' };
  }

  // Compute amount. (Per shipment * days * .50 ) — allow for multi but here 1
  const amountCents = await computeUpdateSubscriptionAmountCents(days, 1);

  // Build return URLs — point to a thank you that can mark paid (see /subscribe/success )
  const origin = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  const successUrl = `${origin}/subscribe/success?session_id={CHECKOUT_SESSION_ID}&sub=${sub.id}`;
  const cancelUrl = `${origin}/track?ref=${encodeURIComponent(ref)}`;

  try {
    const { url } = await createUpdatesCheckoutSession({
      shipperEmail: email,
      amountCents,
      description: `${days}-day AI shipment updates (email + SMS) for ${ref}`,
      successUrl,
      cancelUrl,
      metadata: {
        subscription_id: sub.id,
        shipment_reference: ref,
        days: String(days),
      },
    });
    return { checkoutUrl: url };
  } catch (e: any) {
    return { error: 'Failed to start checkout. ' + (e?.message || '') };
  }
}

/**
 * Staff/Admin: bulk create shipments from newline-separated CSV or raw text.
 * Minimal required columns: reference_number,destination_city   (others are optional)
 * Example line:
 *   ref-number,destination_city,"Los Angeles,CA",optional_carrier,optional_tracking_number,optional_shipper_email
 * Creates shippers if email present as a convenience for admin proxy registration.
 */
export async function bulkCreateShipmentsFromText(rawText: string) {
  await requireStaffOrAdmin();
  const supabase = await createClient();

  const lines = rawText
    .trim()
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) return { error: 'Paste at least one line.' };

  const created: string[] = [];
  const errors: string[] = [];

  for (const line of lines) {
    // Very forgiving parser (comma separated, tolerate quotes poorly but works for common cases)
    const parts = line.split(',').map((p) => p.trim().replace(/^"|"$/g, ''));
    const reference_number = parts[0];
    const destination_city = parts[1];
    const origin_city = parts[2] || null;
    const carrier = parts[3] || null;
    const carrier_tracking_number = parts[4] || null;
    const shipper_email = parts[5] || null;
    const shipper_phone = parts[6] || null;
    const shipper_name = parts[7] || shipper_email || 'Shipper';

    if (!reference_number || !destination_city) {
      errors.push(`Skipped invalid line: ${line}`);
      continue;
    }

    // Create (or ignore conflict) shipment
    const { data: ship, error: shipErr } = await (supabase as any)
      .from('shipments')
      .upsert(
        {
          reference_number,
          destination_city,
          origin_city,
          carrier,
          carrier_tracking_number,
          status: 'booked',
        },
        { onConflict: 'reference_number' }
      )
      .select()
      .single();

    if (shipErr || !ship) {
      errors.push(`Failed to upsert ${reference_number}: ${shipErr?.message}`);
      continue;
    }

    // Optional shipper creation/proxy
    let shipperId: string | null = null;
    if (shipper_email) {
      const { data: sh } = await (supabase as any)
        .from('shippers')
        .upsert({ email: shipper_email.toLowerCase(), phone: shipper_phone, full_name: shipper_name }, { onConflict: 'email' })
        .select('id')
        .single();
      shipperId = sh?.id || null;

      if (shipperId) {
        // Auto link subscription to pay later
        await (supabase as any).from('shipment_subscriptions').upsert(
          {
            shipment_id: ship.id,
            shipper_id: shipperId,
            is_active: true,
            notes: 'admin-registered proxy subscription',
          },
          { onConflict: 'shipment_id,shipper_id' }
        );
      }
    }

    created.push(reference_number);
  }

  return { created, errors };
}

/**
 * Admin: run the AI agent synchronously.
 * Returns summary counts of what was generated/sent.
 */
export async function triggerAiAgentRun() {
  await requireStaffOrAdmin();
  return await runAiShipmentUpdates();
}

/**
 * Client-visible confirmation success after Stripe redirects with session_id
 * We simply verify paid and extend paid_until roughly for subscription record.
 */
export async function finalizeSubscriptionPayment(searchParams: {
  session_id?: string | null;
  sub?: string | null;
}) {
  const supabase = await createClient();
  const sessionId = searchParams.session_id;
  const subscriptionId = searchParams.sub;

  if (!sessionId || !subscriptionId) {
    return { error: 'Missing checkout details.' };
  }

  // Load the subscription first
  const { data: sub } = await (supabase as any)
    .from('shipment_subscriptions')
    .select('*')
    .eq('id', subscriptionId)
    .single();

  if (!sub) return { error: 'Subscription not found' };

  // Retrieve Checkout from Stripe and check paid
  const stripe = (await import('stripe')).default;
  const skey = process.env.STRIPE_SECRET_KEY!;
  const StripeClient = new stripe(skey, { apiVersion: '2026-05-27.dahlia' });

  try {
    const sess = await StripeClient.checkout.sessions.retrieve(sessionId);
    if (sess.payment_status === 'paid') {
      // You can look at amount etc from sess.amount_total
      const days = parseInt((sess.metadata?.days as string) || '7', 10);
      const paidUntil = new Date(Date.now() + days * 86400 * 1000);

      await (supabase as any)
        .from('shipment_subscriptions')
        .update({
          paid_until: paidUntil.toISOString(),
          stripe_checkout_session_id: sessionId,
          updated_at: new Date().toISOString(),
        })
        .eq('id', subscriptionId);

      // Record a payment log
      await (supabase as any).from('payments').insert({
        shipment_subscription_id: subscriptionId,
        shipper_id: sub.shipper_id,
        stripe_payment_intent: (sess.payment_intent as string) || null,
        amount_cents: sess.amount_total || 0,
        currency: 'usd',
        status: 'succeeded',
        description: sess.metadata?.description || 'AI updates subscription',
        period_end: paidUntil.toISOString(),
      });

      return { success: true, paid_until: paidUntil.toISOString() };
    }
    return { error: 'Payment not marked complete yet.' };
  } catch (e: any) {
    return { error: 'Could not verify payment. ' + (e?.message || '') };
  }
}

/** Admin create single shipment helper (simple form) */
export async function createShipment(formData: FormData) {
  await requireStaffOrAdmin();
  const supabase = await createClient();

  const ref = (formData.get('reference_number') as string || '').trim().toUpperCase();
  const dest = (formData.get('destination_city') as string || '').trim();
  const origin = (formData.get('origin_city') as string || '').trim() || null;
  const carrier = (formData.get('carrier') as string || '').trim() || null;
  const track = (formData.get('carrier_tracking_number') as string || '').trim() || null;

  if (!ref || !dest) {
    // Simple error is handled via re-render banner outside; but to keep happy for form we redirect on error with a ?error but for now throw for debug display is ok
    throw new Error('Reference and destination city required');
  }

  const { error } = await (supabase as any).from('shipments').upsert({
    reference_number: ref,
    destination_city: dest,
    origin_city: origin,
    carrier,
    carrier_tracking_number: track,
    status: 'booked',
  }, { onConflict: 'reference_number' });

  if (error) {
    throw new Error(error.message);
  }

  // On success, revalidate and redirect back to page (action must return void promise)
  redirect('/admin/shipments');
}
