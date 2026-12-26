// call.wireddiff.ca/desk: the touch panel on Josh's desk (repo touchkiosk). Finds the call he's in and opens the buttons for it.
import { redirect } from 'next/navigation';
import { HOST_IDENTITY, isHost, roomService } from '@/lib/server-env';

export const dynamic = 'force-dynamic';

export default async function FindCall() {
  if (!(await isHost())) redirect('/host');
  let room: string | null = null;
  try {
    const svc = roomService();
    const rooms = (await svc?.listRooms())?.filter((r) => r.numParticipants > 0) ?? [];
    for (const r of rooms.sort((a, b) => Number(b.creationTime - a.creationTime)))
      if ((await svc!.listParticipants(r.name)).some((p) => p.identity.startsWith(HOST_IDENTITY))) {
        room = r.name;
        break;
      }
  } catch (e) {
    console.error('desk: could not look for the call', e);
  }
  if (room) redirect(`/desk/${room}`);
  return (
    <main className="wd-rm wd-rm-none">
      <meta httpEquiv="refresh" content="4" />
      <h1 className="wd-h1">
        NO CALL <span className="wd-sticker">YET.</span>
      </h1>
      <p className="wd-sub">
        Join a call on your computer. Your buttons show up here by themselves.
      </p>
    </main>
  );
}
