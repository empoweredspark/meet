import { notFound, redirect } from 'next/navigation';
import { isHost, isRoomName } from '@/lib/server-env';
import { Remote } from '@/lib/Remote';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Remote' };
export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  viewportFit: 'cover' as const,
  themeColor: '#0a0a0a',
};

export default async function RemotePage(props: { params: Promise<{ roomName: string }> }) {
  const { roomName } = await props.params;
  if (!isRoomName(roomName)) notFound();
  if (!(await isHost())) redirect('/host');
  return <Remote roomName={roomName} />;
}
