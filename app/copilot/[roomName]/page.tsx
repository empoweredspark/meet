// The copilot on its own (WD Live step 5c, docs/changes/copilot-popout.md): call.wireddiff.ca/copilot/<room>.
// For Josh's right-hand monitor; the WD Live bridge's "layout" opens and places it. Host only.
import { notFound } from 'next/navigation';
import { Copilot } from '@/lib/Copilot';
import { isHost, isRoomName } from '@/lib/server-env';

export const dynamic = 'force-dynamic';

export default async function CopilotPopout(props: { params: Promise<{ roomName: string }> }) {
  const { roomName } = await props.params;
  if (!isRoomName(roomName)) notFound();
  if (!(await isHost())) {
    return (
      <main className="wd-cp-pop wd-cp-pop-out">
        <p>
          Only Josh sees the copilot. Sign this browser in at call.wireddiff.ca/host first, then
          come back.
        </p>
      </main>
    );
  }
  return (
    <main className="wd-cp-pop">
      <title>{`Copilot · ${roomName}`}</title>
      <Copilot roomName={roomName} popped />
    </main>
  );
}
