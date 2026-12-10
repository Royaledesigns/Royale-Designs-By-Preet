import { NextResponse } from 'next/server';
import { refreshInstagramTokenIfNeeded } from '@/lib/instagram-token';

// Runs once a day (see vercel.json). Does nothing until the saved Instagram
// token is about 20 days old, then swaps it for a fresh 60-day one — so the
// token never gets anywhere near its expiry. See lib/instagram-token.js.
//
// If CRON_SECRET is set in Vercel, Vercel sends it with each scheduled run
// and anything else is turned away. The response never contains the token.
export const dynamic = 'force-dynamic';

export async function GET(request) {
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const result = await refreshInstagramTokenIfNeeded();
    return NextResponse.json(result);
  } catch (err) {
    console.error(err.message);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
