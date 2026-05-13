const WA_API_VERSION = 'v19.0';
const PHONE_NUMBER_ID = process.env.WA_PHONE_NUMBER_ID ?? '';
const ACCESS_TOKEN = process.env.WA_ACCESS_TOKEN ?? '';
const BASE = `https://graph.facebook.com/${WA_API_VERSION}/${PHONE_NUMBER_ID}`;

async function waPost(endpoint: string, body: unknown) {
  const res = await fetch(`${BASE}${endpoint}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${ACCESS_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`WhatsApp API error ${res.status}: ${err}`);
  }
  return res.json();
}

export async function sendTextMessage(to: string, text: string) {
  return waPost('/messages', {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to,
    type: 'text',
    text: { body: text, preview_url: false },
  });
}

export async function sendButtonMessage(
  to: string,
  body: string,
  buttons: { id: string; title: string }[]
) {
  return waPost('/messages', {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to,
    type: 'interactive',
    interactive: {
      type: 'button',
      body: { text: body },
      action: {
        buttons: buttons.slice(0, 3).map(b => ({
          type: 'reply',
          reply: { id: b.id, title: b.title.slice(0, 20) },
        })),
      },
    },
  });
}

export async function markRead(messageId: string) {
  return waPost('/messages', {
    messaging_product: 'whatsapp',
    status: 'read',
    message_id: messageId,
  });
}

export function isConfigured() {
  return Boolean(PHONE_NUMBER_ID && ACCESS_TOKEN);
}
