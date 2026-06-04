import { NextResponse } from 'next/server';
import { runAiShipmentUpdates } from '@/lib/agent/send-updates';

export const dynamic = 'force-dynamic';

/**
 * Simple protected AI agent trigger endpoint.
 * Call POST /api/agent/run?secret=YOUR_AGENT_SECRET
 * Or hit from an external cron job.
 * Use a value stored in AGENT_RUN_SECRET env (keep secret).
 */
export async function POST(req: Request) {
  const url = new URL(req.url);

  const provided = url.searchParams.get('secret');
  const expected = process.env.AGENT_RUN_SECRET;

  // Require the env secret (no bypass). Set this only on secure crons.
  if (!expected || provided !== expected) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const result = await runAiShipmentUpdates();
    return NextResponse.json({ ok: true, ...result });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Failed' }, { status: 500 });
  }
}
