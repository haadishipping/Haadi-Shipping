'use server';

import { createClient } from '@/lib/supabase/server';
import { fetchCarrierStatus } from '@/lib/carriers/fetch-status';
import { generateShipmentUpdateMessage } from '@/lib/ai/generate-shipment-message';
import { sendEmailViaPostmark } from '@/lib/email/postmark';
import { sendSmsViaTwilio } from '@/lib/sms/twilio';
import type { Shipment, ShipmentSubscription, Shipper } from '@/types/supabase';

const AI_MAX_CALLS_PER_RUN = 40; // safety throttle per function invocation (basic rate limiting)

interface RunResult {
  processed: number;
  sentEmails: number;
  sentSms: number;
  skipped: number;
  errors: string[];
}

/**
 * Run the Haadi Shipping AI marketing update agent once.
 * Call via admin-only route/handler.
 * Enforces is_active + paid_until > now for subscriptions.
 * Idempotent: will not send the same channel more frequently than every ~6-18h on the same sub.
 */
export async function runAiShipmentUpdates(): Promise<RunResult> {
  const supabase = await createClient();

  const result: RunResult = { processed: 0, sentEmails: 0, sentSms: 0, skipped: 0, errors: [] };

  // Find active subscriptions with funding
  const { data: subs, error } = await (supabase as any)
    .from('shipment_subscriptions')
    .select('*, shipments(*), shippers(*)')
    .eq('is_active', true)
    .gt('paid_until', new Date().toISOString())
    .limit(200);

  if (error || !subs) {
    result.errors.push(error?.message || 'Failed to load subscriptions');
    return result;
  }

  let aiCalls = 0;

  for (const sub of subs as any[]) {
    result.processed++;
    const shipment: Shipment = sub.shipments;
    const shipper: Shipper = sub.shippers;
    const subscriptionId: string = sub.id;

    if (!shipment || !shipper) {
      result.skipped++;
      continue;
    }

    // Pull latest carrier live data when we have tracking # — this also stores snapshot
    let latestSnapshot: { status: string | null; location: string | null; eta: string | null } = {
      status: shipment.status,
      location: shipment.current_location,
      eta: shipment.latest_eta,
    };

    try {
      if (shipment.carrier_tracking_number) {
        const fetched = await fetchCarrierStatus(shipment);
        if (fetched.status || fetched.location) {
          latestSnapshot = { status: fetched.status, location: fetched.location, eta: fetched.eta };

          // Persist a new shipment_update row + update shipment last values
          await (supabase as any).from('shipment_updates').insert({
            shipment_id: shipment.id,
            status: fetched.status,
            status_detail: fetched.status,
            location: fetched.location,
            eta: fetched.eta,
            raw: fetched.raw || {},
          });

          await (supabase as any)
            .from('shipments')
            .update({
              status: fetched.status || shipment.status,
              current_location: fetched.location,
              latest_eta: fetched.eta,
              last_checked_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            })
            .eq('id', shipment.id);
        }
      }
    } catch (e: any) {
      result.errors.push(`Carrier fetch for ${shipment.reference_number}: ${e.message || e}`);
    }

    // Decide if we sent recently (anti-spam): skip if both channels sent in last 10 hours
    const { data: recent } = await (supabase as any)
      .from('communications')
      .select('channel,created_at')
      .eq('shipment_subscription_id', subscriptionId)
      .gte('created_at', new Date(Date.now() - 1000 * 3600 * 10).toISOString());

    const recentChannels = new Set((recent || []).map((c: any) => c.channel));
    const shouldEmail = !recentChannels.has('email');
    const shouldSms = !recentChannels.has('sms');

    if (!shouldEmail && !shouldSms) {
      result.skipped++;
      continue;
    }

    // Throttle the AI calls
    if (aiCalls >= AI_MAX_CALLS_PER_RUN) {
      result.skipped++;
      continue;
    }

    aiCalls++;

    // Generate messages (one context, but channel-specific length)
    const updateCtx = {
      shipmentReference: shipment.reference_number,
      fullName: shipper.full_name,
      status: latestSnapshot.status,
      location: latestSnapshot.location,
      eta: latestSnapshot.eta,
      origin: shipment.origin_city,
      destination: shipment.destination_city,
      carrier: shipment.carrier,
    };

    try {
      if (shouldEmail && updateCtx.status) {
        const body = await generateShipmentUpdateMessage(updateCtx, 'email');
        const emailRes = await sendEmailViaPostmark({
          to: shipper.email,
          subject: `Haadi Shipping Update • ${shipment.reference_number}`,
          textBody: body,
        });
        await (supabase as any).from('communications').insert({
          shipment_subscription_id: subscriptionId,
          channel: 'email',
          subject: `Haadi Shipping Update • ${shipment.reference_number}`,
          body,
          status: emailRes.success ? 'sent' : 'failed',
          provider_message_id: emailRes.messageId || null,
          error: emailRes.error || null,
          sent_at: emailRes.success ? new Date().toISOString() : null,
        });
        if (emailRes.success) result.sentEmails++;
        else result.errors.push(`Email to ${shipper.email} failed: ${emailRes.error}`);
      }

      if (shouldSms && shipper.phone && updateCtx.status) {
        const smsBody = await generateShipmentUpdateMessage(updateCtx, 'sms');
        const smsRes = await sendSmsViaTwilio({ to: shipper.phone, body: smsBody });
        await (supabase as any).from('communications').insert({
          shipment_subscription_id: subscriptionId,
          channel: 'sms',
          body: smsBody,
          status: smsRes.success ? 'sent' : 'failed',
          provider_message_id: smsRes.sid || null,
          error: smsRes.error || null,
          sent_at: smsRes.success ? new Date().toISOString() : null,
        });
        if (smsRes.success) result.sentSms++;
        else result.errors.push(`SMS to ${shipper.phone} failed: ${smsRes.error}`);
      }
    } catch (e: any) {
      result.errors.push(`Message gen/send for ${shipment.reference_number}: ${e.message || e}`);
    }
  }

  return result;
}
