'use server';

import type { Database } from '@/types/supabase';

/**
 * Carrier status fetcher.
 * Currently implements Shippo real API (preferred per prompt).
 * Set SHIPPO_API_KEY (or EASYPOST_API_KEY in future impl).
 *
 * Returns normalized snapshot fields or throws on hard error.
 */
export async function fetchCarrierStatus(shipment: {
  carrier?: string | null;
  carrier_tracking_number?: string | null;
}): Promise<{
  status: string | null;
  location: string | null;
  eta: string | null;
  raw: any;
}> {
  const shippoKey = process.env.SHIPPO_API_KEY;
  const easypostKey = process.env.EASYPOST_API_KEY;

  if (!shipment.carrier_tracking_number) {
    // No tracking ref — cannot poll external. Return nulls.
    return { status: null, location: null, eta: null, raw: null };
  }

  // Shippo (REST) - preferred
  if (shippoKey) {
    // https://goshippo.com/docs/tracking
    const resp = await fetch('https://api.goshippo.com/tracks/', {
      method: 'POST',
      headers: {
        Authorization: `ShippoToken ${shippoKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        carrier: (shipment.carrier || '').toLowerCase().replace(/\s+/g, '') || 'shippo',
        tracking_number: shipment.carrier_tracking_number,
      }),
    });

    if (!resp.ok) {
      const errText = await resp.text().catch(() => '');
      throw new Error(`Shippo track failed (${resp.status}): ${errText}`);
    }

    const data = await resp.json();

    // Map Shippo → our normalized fields
    // data.tracking_status.status  (e.g. DELIVERED, TRANSIT, PRE_TRANSIT, FAILURE, UNKNOWN)
    // data.tracking_status.status_details
    // data.tracking_status.location
    // data.eta (sometimes) / data.tracking_status.eta
    return {
      status: data?.tracking_status?.status || data?.tracking_status?.status_details || null,
      location: data?.tracking_status?.location?.city || data?.tracking_status?.location || null,
      eta: data?.eta || data?.tracking_status?.eta || null,
      raw: data,
    };
  }

  // EasyPost path (REST example)
  if (easypostKey) {
    // Example: GET https://api.easypost.com/v2/trackers?tracking_code=...
    // For demo we just do the basics. Expand when key real.
    const url = `https://api.easypost.com/v2/trackers?tracking_code=${encodeURIComponent(shipment.carrier_tracking_number)}`;
    const resp = await fetch(url, {
      headers: {
        Authorization: `Basic ${Buffer.from(easypostKey + ':').toString('base64')}`,
      },
    });
    if (!resp.ok) throw new Error(`EasyPost API error: ${resp.status}`);
    const json = await resp.json();
    const tracker = json.trackers?.[0] || json;
    return {
      status: tracker?.status || tracker?.tracking_details?.[0]?.message || null,
      location: tracker?.tracking_details?.[0]?.tracking_location?.city || null,
      eta: tracker?.est_delivery_date || null,
      raw: tracker,
    };
  }

  // No carrier configured: return neutral
  return {
    status: 'unknown',
    location: null,
    eta: null,
    raw: { note: 'No carrier API configured (set SHIPPO_API_KEY or EASYPOST_API_KEY)' },
  };
}
