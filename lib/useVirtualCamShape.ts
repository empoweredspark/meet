'use client';

// Josh's camera is OBS's virtual camera. The room asks for a 1280x720 (16:9) camera, and livekit-client passes that
// to getUserMedia, so Chrome crops and scales whatever OBS sends ("crop-and-scale") before it leaves Josh's browser.
// For the OBS Virtual Camera only (real cameras keep the 720p preset), reopen it once it's published with no size or
// shape asked for and resizeMode 'none', so the client gets OBS's picture as OBS made it (1920x1080 now, not a
// downscaled 1280x720), and a tall picture won't be cut to a wide strip if OBS can ever send one.
// Checked on Josh's Mac, 3 Dec 2026: old settings gave 1280x720 crop-and-scale; these give 1920x1080 resizeMode none.
//
// Note: OBS's virtual camera on macOS only sends 1920x1080 at the moment, even on a 1080x1920 canvas. See
// docs/changes/virtual-camera-shape.md.

import React from 'react';
import { RoomEvent, Track, type LocalVideoTrack, type Room, type VideoCaptureOptions } from 'livekit-client';

const OBS_CAMERA = /OBS Virtual Camera/i;

export function useVirtualCamShape(room: Room) {
  React.useEffect(() => {
    let busy = false;
    const check = async () => {
      const t = room.localParticipant.getTrackPublication(Track.Source.Camera)?.videoTrack as LocalVideoTrack | undefined;
      if (!t || busy || !OBS_CAMERA.test(t.mediaStreamTrack.label)) return;
      // Already opened our way (later restarts, like unmuting, keep these settings).
      if ((t.mediaStreamTrack.getConstraints() as { resizeMode?: string }).resizeMode === 'none') return;
      busy = true;
      try {
        const deviceId = t.mediaStreamTrack.getSettings().deviceId;
        await t.restartTrack({ deviceId: deviceId ? { exact: deviceId } : undefined, resizeMode: 'none' } as VideoCaptureOptions);
        const s = t.mediaStreamTrack.getSettings();
        console.info(`[wd] OBS camera at its own size: ${s.width}x${s.height}`);
      } catch (e) {
        console.warn('[wd] OBS camera reopen failed', e);
      } finally {
        busy = false;
      }
    };
    room.on(RoomEvent.LocalTrackPublished, check);
    void check();
    return () => {
      room.off(RoomEvent.LocalTrackPublished, check);
    };
  }, [room]);
}
