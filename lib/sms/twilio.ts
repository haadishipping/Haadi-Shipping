'use server';

/**
 * Twilio SMS direct REST send.
 */
export async function sendSmsViaTwilio(params: {
  to: string;
  body: string;
}): Promise<{ success: boolean; sid?: string; error?: string }> {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const fromPhone = process.env.TWILIO_PHONE_NUMBER;

  if (!accountSid || !authToken || !fromPhone) {
    return { success: false, error: 'Twilio credentials not fully configured' };
  }

  // Basic Auth header
  const auth = Buffer.from(`${accountSid}:${authToken}`).toString('base64');

  const form = new URLSearchParams();
  form.set('From', fromPhone);
  form.set('To', params.to);
  form.set('Body', params.body);

  try {
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: form.toString(),
    });

    const data = await res.json().catch(() => ({}));
    if (res.ok && data.sid) {
      return { success: true, sid: data.sid };
    }
    return { success: false, error: data?.message || data?.error_message || `Twilio HTTP ${res.status}` };
  } catch (err: any) {
    return { success: false, error: String(err?.message || err) };
  }
}
