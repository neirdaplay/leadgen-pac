import { env } from '../env.ts';

export interface Email {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

/**
 * Envoi d'email transactionnel. Fournisseur choisi par EMAIL_PROVIDER : « resend » ou « brevo ».
 * Ne lève jamais d'erreur : un email qui échoue ne doit pas faire perdre le lead.
 */
export async function sendEmail(mail: Email): Promise<boolean> {
  const provider = env('EMAIL_PROVIDER');
  const from = env('EMAIL_FROM');
  if (!provider || !from) {
    console.warn('[email] EMAIL_PROVIDER ou EMAIL_FROM manquant : email non envoyé.');
    return false;
  }
  try {
    let res: Response;
    if (provider === 'resend') {
      const key = env('RESEND_API_KEY');
      if (!key) throw new Error('RESEND_API_KEY manquant');
      res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
        body: JSON.stringify({ from, to: [mail.to], subject: mail.subject, text: mail.text, html: mail.html }),
        signal: AbortSignal.timeout(8000),
      });
    } else if (provider === 'brevo') {
      const key = env('BREVO_API_KEY');
      if (!key) throw new Error('BREVO_API_KEY manquant');
      const m = /^(.*)<(.+)>$/.exec(from);
      const sender = m ? { name: m[1]!.trim(), email: m[2]!.trim() } : { email: from };
      res = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: { 'api-key': key, 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({
          sender,
          to: [{ email: mail.to }],
          subject: mail.subject,
          textContent: mail.text,
          htmlContent: mail.html ?? `<pre style="font-family:inherit;white-space:pre-wrap">${escapeHtml(mail.text)}</pre>`,
        }),
        signal: AbortSignal.timeout(8000),
      });
    } else {
      throw new Error(`EMAIL_PROVIDER inconnu : ${provider}`);
    }
    if (!res.ok) console.error('[email] échec', res.status, await res.text());
    return res.ok;
  } catch (e) {
    console.error('[email] erreur', e);
    return false;
  }
}

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}
