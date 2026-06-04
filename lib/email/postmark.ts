'use server';

/**
 * Postmark email sender helper.
 * Uses authenticated Server Token from env POSTMARK_SERVER_TOKEN.
 * Caller must pass a verified FROM address.
 */
export async function sendEmailViaPostmark(params: {
  to: string;
  from?: string;
  subject: string;
  htmlBody?: string; // fallback to text
  textBody?: string;
}): Promise<{ success: boolean; messageId?: string; error?: string }> {
  const token = process.env.POSTMARK_SERVER_TOKEN;
  if (!token) {
    return { success: false, error: 'Postmark server token not configured' };
  }
  const from = params.from || process.env.POSTMARK_FROM_EMAIL || 'updates@haadishipping.com';

  try {
    const res = await fetch('https://api.postmarkapp.com/email', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'X-Postmark-Server-Token': token,
      },
      body: JSON.stringify({
        From: from,
        To: params.to,
        Subject: params.subject,
        HtmlBody: params.htmlBody || undefined,
        TextBody: params.textBody || params.subject,
        MessageStream: 'outbound',
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      return { success: true, messageId: data?.MessageID || data?.MessageId };
    }
    return { success: false, error: data?.Message || data?.ErrorCode || `Postmark HTTP ${res.status}` };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Unknown Postmark error' };
  }
}
