import { google } from 'googleapis';
import { getDb } from './db';

export function getOAuthClient() {
  const base = process.env.APP_URL ?? 'http://localhost:30001';
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    `${base}/api/auth/gmail/callback`
  );
}

export function getAuthUrl() {
  const client = getOAuthClient();
  return client.generateAuthUrl({
    access_type: 'offline',
    prompt: 'consent',
    scope: [
      'https://www.googleapis.com/auth/gmail.send',
      'https://www.googleapis.com/auth/gmail.readonly',
    ],
  });
}

export function saveTokens(tokens: Record<string, unknown>) {
  const db = getDb();
  db.prepare(`CREATE TABLE IF NOT EXISTS gmail_tokens (
    id INTEGER PRIMARY KEY,
    access_token TEXT,
    refresh_token TEXT,
    expiry_date INTEGER
  )`).run();
  db.prepare('DELETE FROM gmail_tokens').run();
  db.prepare('INSERT INTO gmail_tokens (id, access_token, refresh_token, expiry_date) VALUES (1, ?, ?, ?)')
    .run(tokens.access_token as string, tokens.refresh_token as string ?? null, tokens.expiry_date as number ?? null);
}

export function loadTokens(): Record<string, unknown> | null {
  const db = getDb();
  try {
    db.prepare(`CREATE TABLE IF NOT EXISTS gmail_tokens (
      id INTEGER PRIMARY KEY,
      access_token TEXT,
      refresh_token TEXT,
      expiry_date INTEGER
    )`).run();
    return db.prepare('SELECT * FROM gmail_tokens WHERE id=1').get() as Record<string, unknown> | null;
  } catch { return null; }
}

export async function getAuthorizedClient() {
  const tokens = loadTokens();
  if (!tokens) throw new Error('Gmail not connected. Please authorize first.');
  const client = getOAuthClient();
  client.setCredentials(tokens);
  return client;
}

export async function sendEmail(to: string, subject: string, body: string) {
  const auth = await getAuthorizedClient();
  const gmail = google.gmail({ version: 'v1', auth });

  const from = process.env.GMAIL_SENDER!;
  const raw = btoa(
    `From: ${from}\r\nTo: ${to}\r\nSubject: ${subject}\r\nContent-Type: text/html; charset=utf-8\r\n\r\n${body}`
  ).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

  const res = await gmail.users.messages.send({
    userId: 'me',
    requestBody: { raw },
  });
  return res.data;
}

export async function checkReplies(): Promise<{ threadId: string; messageId: string; from: string; subject: string; snippet: string }[]> {
  const auth = await getAuthorizedClient();
  const gmail = google.gmail({ version: 'v1', auth });

  const since = Math.floor((Date.now() - 24 * 60 * 60 * 1000) / 1000);
  const res = await gmail.users.messages.list({
    userId: 'me',
    q: `in:inbox after:${since}`,
    maxResults: 50,
  });

  const messages = res.data.messages ?? [];
  const results = [];

  for (const msg of messages) {
    const detail = await gmail.users.messages.get({ userId: 'me', id: msg.id! });
    const headers = detail.data.payload?.headers ?? [];
    const from    = headers.find(h => h.name === 'From')?.value    ?? '';
    const subject = headers.find(h => h.name === 'Subject')?.value ?? '';
    results.push({
      threadId:  detail.data.threadId ?? '',
      messageId: msg.id!,
      from,
      subject,
      snippet: detail.data.snippet ?? '',
    });
  }
  return results;
}
