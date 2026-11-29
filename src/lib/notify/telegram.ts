import { env } from '../env.ts';

/** Envoie un message texte au chat Telegram configuré. Ne lève jamais d'erreur. */
export async function sendTelegram(text: string): Promise<boolean> {
  const token = env('TELEGRAM_BOT_TOKEN');
  const chatId = env('TELEGRAM_CHAT_ID');
  if (!token || !chatId) {
    console.warn('[telegram] TELEGRAM_BOT_TOKEN ou TELEGRAM_CHAT_ID manquant : notification non envoyée.');
    return false;
  }
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) console.error('[telegram] échec', res.status, await res.text());
    return res.ok;
  } catch (e) {
    console.error('[telegram] erreur', e);
    return false;
  }
}
