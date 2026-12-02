// Short call links: call.wireddiff.ca/josh-x-acme-7k2p  (same room page as /rooms/<name>)
import { notFound } from 'next/navigation';
import { isRoomSlug } from '@/lib/brand';
import RoomPage from '../rooms/[roomName]/page';

export default async function ShortRoomPage(props: Parameters<typeof RoomPage>[0]) {
  const { roomName } = await props.params;
  if (!isRoomSlug(roomName)) notFound();
  return RoomPage(props);
}
