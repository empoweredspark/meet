'use client';

// Device detection (2 Dec 2026, WD Live step 3). No button for the client: this works out whether they're on a
// phone, tablet or computer, and which way the screen is turned, and puts it on their LiveKit participant as
// attributes:
//
//   device       phone | tablet | desktop
//   orientation  portrait | landscape   (updated when they rotate the phone, or resize the window)
//
// Josh's WD Live bridge reads these and switches OBS to the tall (9:16) or wide (16:9) picture and the matching
// waiting poster, so a client on a phone gets a full-screen picture instead of a letterboxed strip.

import React from 'react';
import { ConnectionState, RoomEvent, type Room } from 'livekit-client';

export type DeviceKind = 'phone' | 'tablet' | 'desktop';
export type Orientation = 'portrait' | 'landscape';
export type DeviceInfo = { device: DeviceKind; orientation: Orientation };

/** Inputs for detectDevice(), so it can be tested without a browser. */
export type DeviceSignals = {
  userAgent: string;
  uaMobile?: boolean; // navigator.userAgentData.mobile (Chrome/Edge), when there
  maxTouchPoints: number;
  screenW: number; // screen size in CSS pixels
  screenH: number;
  viewW: number; // window size in CSS pixels
  viewH: number;
  orientationType?: string; // screen.orientation.type, e.g. 'portrait-primary'
};

const PHONE_UA =
  /iPhone|iPod|Android.+Mobile|Windows Phone|BlackBerry|webOS|Opera Mini|IEMobile|Mobile Safari/i;
const TABLET_UA = /iPad|Android(?!.*Mobile)|Tablet|Silk|Kindle|PlayBook/i;

export function detectDevice(s: DeviceSignals): DeviceInfo {
  const shortSide = Math.min(s.screenW, s.screenH);
  const touch = s.maxTouchPoints > 1;
  // iPadOS 13+ says it's a Mac; a "Mac" with a touchscreen is an iPad.
  const iPadAsMac = /Macintosh/.test(s.userAgent) && touch;

  let device: DeviceKind;
  if (iPadAsMac || TABLET_UA.test(s.userAgent)) device = shortSide < 500 ? 'phone' : 'tablet';
  else if (s.uaMobile || PHONE_UA.test(s.userAgent)) device = shortSide >= 600 ? 'tablet' : 'phone';
  else if (touch && shortSide < 500)
    device = 'phone'; // unknown browser on a small touchscreen
  else device = 'desktop';

  // Phones and tablets: which way the screen is turned. Computers: the shape of the window.
  let orientation: Orientation;
  if (device !== 'desktop' && s.orientationType)
    orientation = s.orientationType.startsWith('portrait') ? 'portrait' : 'landscape';
  else orientation = s.viewH > s.viewW ? 'portrait' : 'landscape';
  return { device, orientation };
}

function readSignals(): DeviceSignals {
  const nav = navigator as Navigator & { userAgentData?: { mobile?: boolean } };
  return {
    userAgent: nav.userAgent,
    uaMobile: nav.userAgentData?.mobile,
    maxTouchPoints: nav.maxTouchPoints ?? 0,
    screenW: window.screen.width,
    screenH: window.screen.height,
    viewW: window.innerWidth,
    viewH: window.innerHeight,
    orientationType: window.screen.orientation?.type,
  };
}

/** Keeps the local participant's device + orientation attributes up to date for the whole call. */
export function useDeviceInfo(room: Room) {
  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    let sent = '';
    let timer: ReturnType<typeof setTimeout> | null = null;

    const push = () => {
      if (room.state !== ConnectionState.Connected) return;
      const info = detectDevice(readSignals());
      const key = `${info.device}|${info.orientation}`;
      if (key === sent) return;
      sent = key;
      room.localParticipant
        .setAttributes({ device: info.device, orientation: info.orientation })
        .catch((e) => {
          sent = ''; // try again on the next change
          console.warn('device attributes not set', e);
        });
    };
    // Rotating a phone fires several events in a row while the browser settles: wait for it to stop.
    const soon = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(push, 400);
    };
    const resent = () => {
      sent = '';
      soon();
    };

    push();
    room.on(RoomEvent.Connected, resent);
    room.on(RoomEvent.Reconnected, resent);
    window.addEventListener('resize', soon);
    window.addEventListener('orientationchange', soon);
    window.screen.orientation?.addEventListener?.('change', soon);
    return () => {
      if (timer) clearTimeout(timer);
      room.off(RoomEvent.Connected, resent);
      room.off(RoomEvent.Reconnected, resent);
      window.removeEventListener('resize', soon);
      window.removeEventListener('orientationchange', soon);
      window.screen.orientation?.removeEventListener?.('change', soon);
    };
  }, [room]);
}
