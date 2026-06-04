import Stripe from 'stripe';

let stripeClient: Stripe | null = null;

export function getStripe(): Stripe {
  if (!stripeClient) {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) throw new Error('STRIPE_SECRET_KEY missing from environment');
    stripeClient = new Stripe(key, { apiVersion: '2026-05-27.dahlia' });
  }
  return stripeClient;
}

/**
 * Compute amount to charge for updates service.
 * Simple model matching spec: $0.50 USD per shipment-day.
 * Pass days and numberOfShipments.
 */
export async function computeUpdateSubscriptionAmountCents(days: number, shipments = 1): Promise<number> {
  const base = 50; // cents
  const amount = base * Math.max(1, days) * Math.max(1, shipments);
  return Math.ceil(amount); // never fractional cents
}

/**
 * Create a Stripe Checkout Session for a one-time payment to activate updates.
 * Redirect back to successUrl which features confirmation that toggles paid_until.
 */
export async function createUpdatesCheckoutSession(params: {
  shipperEmail: string;
  amountCents: number;
  description: string;
  successUrl: string;
  cancelUrl: string;
  metadata?: Record<string, string>;
}): Promise<{ url: string }> {
  const stripe = getStripe();

  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    customer_email: params.shipperEmail,
    line_items: [
      {
        price_data: {
          currency: 'usd',
          product_data: {
            name: 'Haadi Shipping AI Updates (SMS + Email)',
            description: params.description,
          },
          unit_amount: params.amountCents,
        },
        quantity: 1,
      },
    ],
    success_url: params.successUrl,
    cancel_url: params.cancelUrl,
    metadata: params.metadata || {},
  });

  if (!session.url) throw new Error('Stripe failed to create checkout URL');
  return { url: session.url };
}
