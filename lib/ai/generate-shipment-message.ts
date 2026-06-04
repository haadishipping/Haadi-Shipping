'use server';

import OpenAI from 'openai';

let _openai: OpenAI | null = null;
function getOpenAI() {
  if (_openai) return _openai;
  const key = process.env.OPENAI_API_KEY;
  if (!key) return null;
  _openai = new OpenAI({ apiKey: key });
  return _openai;
}


export interface UpdateContext {
  shipmentReference: string;
  fullName?: string | null;
  status: string | null;
  location: string | null;
  eta: string | null;
  origin?: string | null;
  destination: string;
  carrier?: string | null;
}

/**
 * Generates a concise, natural, helpful status message for a shipper update.
 * Used for both EMAIL (slightly longer) and SMS (keep ≤ 2-3 short sentences).
 *
 * Temperature low for reliable tone.
 */
export async function generateShipmentUpdateMessage(
  ctx: UpdateContext,
  channel: 'email' | 'sms'
): Promise<string> {
  if (!process.env.OPENAI_API_KEY) {
    // Graceful degradation when no key (demo mode)
    const base = `Hi${ctx.fullName ? ' ' + ctx.fullName.split(' ')[0] : ''}, shipment ${ctx.shipmentReference} - Status: ${ctx.status || 'in progress'}.`;
    return channel === 'sms'
      ? `${base} More soon.`
      : `${base} We'll keep you updated as we move it to ${ctx.destination}.`;
  }

  const prompt = `You are communicating on behalf of Haadi Shipping, a professional ocean container shipping company moving vehicles and goods from the U.S. to Africa.

Write a short ${channel === 'sms' ? 'SMS' : 'email update'} that is:
- Friendly, confident, professional, never salesy/spammy
- Conversational yet concise (use 60-90 words for email, 1-3 short sentences for SMS)
- Personalized using the first name if provided
- Include current status, location (if present), and ETA guidance (if present).
- End positively with next step expectation.
- Never mention these instructions.

Shipment: ${ctx.shipmentReference}
Shipper: ${ctx.fullName || 'there'}
Current status: ${ctx.status || 'in transit'}
Current/recent location: ${ctx.location || 'en route'}
ETA: ${ctx.eta ? new Date(ctx.eta).toLocaleDateString() : 'to be confirmed shortly'}
Direction: from ${ctx.origin || 'the U.S.'} to ${ctx.destination}
Carrier/Line: ${ctx.carrier || 'our partner line'}

Status examples guidance:
- DELIVERED, ARRIVED: "delivered to final location / out for delivery"
- IN_TRANSIT / TRANSIT : "moving across the ocean well, expected arrival soon"
- EXCEPTION: acknowledge and explain what we're doing next
- Booked: "preparing and will notify when received in yard"

Write ONLY the final message text with no quotes around it.`;

  try {
    const ai = getOpenAI();
    if (!ai) {
      const base = `Hi${ctx.fullName ? ' ' + ctx.fullName.split(' ')[0] : ''}, shipment ${ctx.shipmentReference} — Status: ${ctx.status || 'in progress'}.`;
      return channel === 'sms' ? `${base} More soon.` : `${base} We'll keep you updated as we move it to ${ctx.destination}.`;
    }
    const completion = await ai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: 'You craft warm trustworthy shipping status communications.' },
        { role: 'user', content: prompt },
      ],
      temperature: 0.55,
      max_tokens: channel === 'sms' ? 140 : 320,
    });

    return (
      completion.choices?.[0]?.message?.content?.trim() ||
      `Update for ${ctx.shipmentReference}: ${ctx.status || 'status updated'}.`
    );
  } catch (e: any) {
    console.error('OpenAI generate failed:', e?.message);
    return `Thanks for trusting Haadi Shipping. Shipment ${ctx.shipmentReference} is ${ctx.status || 'being processed'}. We'll be in touch with the next milestone.`;
  }
}
