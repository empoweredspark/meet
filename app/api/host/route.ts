import { NextResponse } from 'next/server';
import { isHost } from '@/lib/server-env';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({ host: await isHost() }, { headers: { 'Cache-Control': 'no-store' } });
}
