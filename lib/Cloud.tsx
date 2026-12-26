'use client';

// The website, live, from the online browser (Hyperbeam). Josh's copy has the control token, so he can click, type and
// scroll right on it. Everyone else's copy only watches.

import React from 'react';
import type { HyperbeamEmbed } from '@hyperbeam/web';

export function CloudSite({
  embed,
  admin,
  volume = 0.6,
  onReady,
  onFail,
}: {
  embed: string;
  admin?: string;
  volume?: number;
  onReady?: (hb: HyperbeamEmbed | null) => void;
  onFail?: () => void;
}) {
  const box = React.useRef<HTMLDivElement>(null);
  const [state, setState] = React.useState<'loading' | 'on' | 'failed'>('loading');
  const cb = React.useRef({ onReady, onFail });
  cb.current = { onReady, onFail };
  React.useEffect(() => {
    let off = false;
    let hb: HyperbeamEmbed | null = null;
    setState('loading');
    (async () => {
      const { default: Hyperbeam } = await import('@hyperbeam/web');
      if (off || !box.current) return;
      hb = await Hyperbeam(box.current, embed, {
        adminToken: admin,
        disableInput: !admin,
        delegateKeyboard: false, // Josh typing in the chat or notes must not type into the website
        volume,
        timeout: 15000,
        onDisconnect: () => {
          if (off) return;
          setState('failed');
          cb.current.onFail?.();
        },
      });
      if (off) return hb.destroy();
      if (admin)
        await hb.setPermissions(hb.userId, {
          control_disabled: false,
          priority: 1,
          idle_timeout: 0,
        });
      setState('on');
      cb.current.onReady?.(hb);
    })().catch((e) => {
      if (off) return;
      console.warn('[wd] website browser', e);
      setState('failed');
      cb.current.onFail?.();
    });
    return () => {
      off = true;
      cb.current.onReady?.(null);
      hb?.destroy();
    };
  }, [embed, admin, volume]);
  return (
    <>
      <div ref={box} className="wd-cloud" />
      {state !== 'on' ? (
        <p className="wd-st-note">
          {state === 'loading' ? 'Opening the website…' : 'The website dropped out. Trying again.'}
        </p>
      ) : null}
    </>
  );
}
