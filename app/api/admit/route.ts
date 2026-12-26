import { NextRequest, NextResponse } from 'next/server';
import { HOST_IDENTITY, isHost, isRoomName, roomService } from '@/lib/server-env';

// Josh opens (or closes) the door.   POST { room, identity, action: 'in' | 'out' } -> { ok }.  Host only.
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  if (!(await isHost())) return NextResponse.json({ ok: false }, { status: 401 });
  const svc = roomService();
  if (!svc) return NextResponse.json({ ok: false }, { status: 503 });
  const b = await request.json().catch(() => null);
  if (
    !isRoomName(b?.room) ||
    typeof b.identity !== 'string' ||
    !b.identity ||
    b.identity.startsWith(HOST_IDENTITY)
  )
    return NextResponse.json({ ok: false }, { status: 400 });
  try {
    if (b.action === 'in') {
      await svc.updateParticipant(b.room, b.identity, {
        permission: {
          canSubscribe: true,
          canPublish: true,
          canPublishData: true,
          canUpdateMetadata: true,
        },
      });
    } else if (b.action === 'out') await svc.removeParticipant(b.room, b.identity);
    else return NextResponse.json({ ok: false }, { status: 400 });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error('admit failed', e);
    return NextResponse.json({ ok: false, reason: 'gone' }, { status: 502 });
  }
}
