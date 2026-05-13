import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const ENV_PATH = path.join(process.cwd(), '.env.local');

const ALLOWED_KEYS = new Set([
  'ANTHROPIC_API_KEY',
  'WA_PHONE_NUMBER_ID',
  'WA_ACCESS_TOKEN',
  'WA_WEBHOOK_SECRET',
  'DEMO_BOOKING_URL',
  'APP_URL',
]);

export async function PATCH(req: NextRequest) {
  const { key, value } = await req.json();

  if (!ALLOWED_KEYS.has(key)) {
    return NextResponse.json({ error: 'Key not allowed' }, { status: 400 });
  }
  if (typeof value !== 'string') {
    return NextResponse.json({ error: 'Value must be a string' }, { status: 400 });
  }

  let content = '';
  try {
    content = fs.readFileSync(ENV_PATH, 'utf8');
  } catch {
    content = '';
  }

  const lines = content.split('\n');
  const keyLine = `${key}=${value}`;
  const idx = lines.findIndex(l => l.startsWith(`${key}=`) || l.startsWith(`# ${key}=`));

  if (idx >= 0) {
    lines[idx] = keyLine;
  } else {
    lines.push(keyLine);
  }

  fs.writeFileSync(ENV_PATH, lines.join('\n'), 'utf8');

  // Hot-reload the env var in the current process so status checks reflect it immediately
  process.env[key] = value;

  return NextResponse.json({ ok: true, message: 'Saved. Restart the dev server for full effect.' });
}
