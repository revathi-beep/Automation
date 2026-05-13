import { NextResponse } from 'next/server';
import { loadTokens } from '@/lib/gmail';

export async function GET() {
  const gmailTokens = loadTokens();

  const anthropicKey = process.env.ANTHROPIC_API_KEY ?? '';
  const anthropicConfigured =
    anthropicKey.length > 20 && !anthropicKey.includes('REPLACE');

  const waPhoneId = process.env.WA_PHONE_NUMBER_ID ?? '';
  const waToken = process.env.WA_ACCESS_TOKEN ?? '';
  const waWebhookSecret = process.env.WA_WEBHOOK_SECRET ?? '';
  const waConfigured = Boolean(waPhoneId && waToken);

  const calendlyUrl = process.env.DEMO_BOOKING_URL ?? '';
  const calendlyConfigured = calendlyUrl.startsWith('https://calendly.com/');

  const appUrl = process.env.APP_URL ?? '';
  const webhookPublic = appUrl.startsWith('https://');

  return NextResponse.json({
    gmail: {
      configured: Boolean(gmailTokens?.access_token),
      sender: process.env.GMAIL_SENDER ?? '',
      clientIdSet: Boolean(process.env.GOOGLE_CLIENT_ID),
      clientSecretSet: Boolean(process.env.GOOGLE_CLIENT_SECRET),
    },
    whatsapp: {
      configured: waConfigured,
      phoneNumberIdSet: Boolean(waPhoneId),
      accessTokenSet: Boolean(waToken),
      webhookSecretSet: Boolean(waWebhookSecret),
    },
    ai: {
      configured: anthropicConfigured,
      provider: 'Anthropic Claude',
      keySet: anthropicKey.length > 20,
    },
    calendly: {
      configured: calendlyConfigured,
      url: calendlyUrl,
    },
    webhook: {
      appUrl,
      isPublic: webhookPublic,
      whatsappWebhookUrl: `${appUrl}/api/webhooks/whatsapp`,
    },
  });
}
