'use client';

import React from 'react';
import { decodePassphrase } from '@/lib/client-utils';
import { DebugMode } from '@/lib/Debug';
import { KeyboardShortcuts } from '@/lib/KeyboardShortcuts';
import { RecordingIndicator } from '@/lib/RecordingIndicator';
import { SettingsMenu } from '@/lib/SettingsMenu';
import { StartsIn, useWaitingInfo, WaitingOverlay } from '@/lib/Waiting';
import { ConnectionDetails } from '@/lib/types';
import {
  formatChatMessageLinks,
  LocalUserChoices,
  PreJoin,
  RoomContext,
  VideoConference,
} from '@livekit/components-react';
import {
  ExternalE2EEKeyProvider,
  RoomOptions,
  VideoCodec,
  VideoPresets,
  Room,
  DeviceUnsupportedError,
  RoomConnectOptions,
  RoomEvent,
  TrackPublishDefaults,
  VideoCaptureOptions,
} from 'livekit-client';
import { useSetupE2EE } from '@/lib/useSetupE2EE';
import { useLowCPUOptimizer } from '@/lib/usePerfomanceOptimiser';
import { companyFromRoom, HOST_NAME } from '@/lib/brand';
import { Wires } from '@/lib/Wires';
import { Copilot } from '@/lib/Copilot';
import { useDeviceInfo } from '@/lib/useDeviceInfo';
import { useVirtualCamShape } from '@/lib/useVirtualCamShape';
import { useLiveNotes } from '@/lib/useLiveNotes';
import { PracticeButton, PracticeTag } from '@/lib/Practice';
import { CallReview } from '@/lib/Review';
import { AfterCall } from '@/lib/AfterCall';
import { isPracticeRoom } from '@/lib/personas';
import toast from 'react-hot-toast';

const CONN_DETAILS_ENDPOINT =
  process.env.NEXT_PUBLIC_CONN_DETAILS_ENDPOINT ?? '/api/connection-details';
const SHOW_SETTINGS_MENU = process.env.NEXT_PUBLIC_SHOW_SETTINGS_MENU == 'true';

export function PageClientImpl(props: {
  roomName: string;
  serverUrl?: string;
  region?: string;
  hq: boolean;
  codec: VideoCodec;
  singlePeerConnection: boolean;
}) {
  const [preJoinChoices, setPreJoinChoices] = React.useState<LocalUserChoices | undefined>(
    undefined,
  );
  // Josh (host cookie) gets the copilot panel. Everyone else gets asked for their website so Josh's brief can be ready.
  const [isHost, setIsHost] = React.useState(false);
  const [hostChecked, setHostChecked] = React.useState(false);
  React.useEffect(() => {
    fetch('/api/host', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => setIsHost(Boolean(d?.host)))
      .catch(() => {})
      .finally(() => setHostChecked(true));
  }, []);
  // Waiting room (step 7a): when the call starts, for the client's join screen.
  const waitInfo = useWaitingInfo(props.roomName);
  const [website, setWebsite] = React.useState('');
  const [business, setBusiness] = React.useState('');
  const extras = React.useRef({ website: '', business: '', isHost: false });
  extras.current = { website, business, isHost };

  const preJoinDefaults = React.useMemo(() => {
    return {
      username: isHost ? 'Josh' : '',
      videoEnabled: true,
      audioEnabled: true,
    };
  }, [isHost]);
  const [connectionDetails, setConnectionDetails] = React.useState<ConnectionDetails | undefined>(
    undefined,
  );

  // DNS and TLS state is cached by the browser, not the Room, so warming up on a separate Room
  // speeds up the conference Room's connect.
  React.useEffect(() => {
    if (props.serverUrl) {
      new Room().prepareConnection(props.serverUrl);
    }
  }, [props.serverUrl]);

  const handlePreJoinSubmit = React.useCallback(async (values: LocalUserChoices) => {
    setPreJoinChoices(values);
    if (!extras.current.isHost) {
      // Fire and forget: the brief is written in the background on wireddiff.ca.
      fetch('/api/brief', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        keepalive: true,
        body: JSON.stringify({
          room: props.roomName,
          name: values.username,
          website: extras.current.website,
          business: extras.current.business,
        }),
      }).catch(() => {});
    }
    const url = new URL(CONN_DETAILS_ENDPOINT, window.location.origin);
    url.searchParams.append('roomName', props.roomName);
    url.searchParams.append('participantName', values.username);
    if (props.region) {
      url.searchParams.append('region', props.region);
    }
    const connectionDetailsResp = await fetch(url.toString());
    const connectionDetailsData = await connectionDetailsResp.json();
    setConnectionDetails(connectionDetailsData);
  }, []);
  const handlePreJoinError = React.useCallback((e: any) => console.error(e), []);

  const practice = isPracticeRoom(props.roomName);
  const company = practice ? null : companyFromRoom(props.roomName);
  const [left, setLeft] = React.useState(false);

  const copyLink = React.useCallback(async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/${props.roomName}`);
      toast.success('Call link copied');
    } catch {
      toast.error('Could not copy. Copy it from the address bar.');
    }
  }, [props.roomName]);

  const title = practice ? (
    <>
      PRACTICE <em>×</em> AI CLIENT
    </>
  ) : company ? (
    <>
      {HOST_NAME.toUpperCase()} <em>×</em> {company.toUpperCase()}
    </>
  ) : (
    <>CALL WITH {HOST_NAME.toUpperCase()}</>
  );

  if (left) {
    return (
      <main className="wd-room" data-lk-theme="default">
        <Wires />
        <div className="wd-bye">
          <div className="wd-prejoin-inner">
            <p className="wd-prompt">
              <b>$</b> call <span>→</span> ended
            </p>
            <h1 className="wd-h1">
              THANKS FOR THE <span className="wd-sticker">CHAT.</span>
            </h1>
            <p className="wd-sub">
              {isHost && practice
                ? 'Practice call done. Want the scorecard?'
                : 'Josh will follow up with next steps. Talk soon.'}
            </p>
            <div className="wd-row" style={{ marginTop: '1.5rem', flexWrap: 'wrap' }}>
              <button
                className="wd-btn wd-btn-ghost"
                onClick={() => {
                  setConnectionDetails(undefined);
                  setPreJoinChoices(undefined);
                  setLeft(false);
                }}
              >
                REJOIN
              </button>
              {isHost ? (
                <PracticeButton />
              ) : (
                <a
                  className="wd-btn wd-btn-pink"
                  href="https://wireddiff.ca"
                  style={{ textDecoration: 'none' }}
                >
                  WIREDDIFF.CA <span aria-hidden>→</span>
                </a>
              )}
            </div>
            {isHost && !practice ? <AfterCall roomName={props.roomName} /> : null}
            {isHost ? <CallReview roomName={props.roomName} auto={practice} /> : null}
          </div>
        </div>
      </main>
    );
  }

  const inCall = connectionDetails !== undefined && preJoinChoices !== undefined;

  return (
    <main className="wd-room" data-lk-theme="default">
      <div className="wd-room-bar">
        <a className="wd-room-title" href="https://wireddiff.ca" aria-label="Wired Different">
          <img src="/brand/wd-icon.png" alt="" width={28} height={28} />
          <span>{title}</span>
        </a>
        <div className="wd-row">
          {isHost ? <PracticeButton small /> : null}
          {practice ? null : (
            <button
              className="wd-btn wd-btn-ghost"
              style={{ padding: '0.55rem 0.9rem', fontSize: '0.75rem' }}
              onClick={copyLink}
            >
              COPY LINK
            </button>
          )}
        </div>
      </div>
      <div className="wd-room-body">
        <div className="wd-stage">
          {!inCall ? (
            <>
              <Wires />
              <div className="wd-prejoin">
                <div className="wd-prejoin-inner">
                  <div className="wd-prejoin-head">
                    <p className="wd-prompt">
                      <b>$</b> join <span>→</span> {props.roomName}
                    </p>
                    <h1 className="wd-h1">
                      {company ? (
                        <>
                          {HOST_NAME.toUpperCase()} <span className="wd-sticker">×</span>{' '}
                          {company.toUpperCase()}
                        </>
                      ) : (
                        <>
                          HOP <span className="wd-sticker">ON.</span>
                        </>
                      )}
                    </h1>
                    <p className="wd-sub">
                      {isHost
                        ? 'Host mode: your copilot is on the right. Only you can see it.'
                        : 'Check your camera and mic, add your name, and you\u2019re in.'}
                    </p>
                    {hostChecked && !isHost ? <StartsIn info={waitInfo} /> : null}
                    {hostChecked && !isHost ? (
                      <div className="wd-extras">
                        <input
                          className="wd-input"
                          placeholder="Your website (so Josh can take a look)"
                          inputMode="url"
                          autoComplete="url"
                          value={website}
                          onChange={(e) => setWebsite(e.target.value)}
                        />
                        <input
                          className="wd-input"
                          placeholder="Business name (optional)"
                          autoComplete="organization"
                          value={business}
                          onChange={(e) => setBusiness(e.target.value)}
                        />
                      </div>
                    ) : null}
                    {hostChecked && !isHost ? (
                      <p className="wd-notice">
                        <i /> Live notes are on: what&apos;s said on this call is turned into text
                        to help Josh follow up. No video or audio is recorded.
                      </p>
                    ) : null}
                  </div>
                  <PreJoin
                    key={isHost ? 'host' : 'guest'}
                    defaults={preJoinDefaults}
                    onSubmit={handlePreJoinSubmit}
                    onError={handlePreJoinError}
                    userLabel="Your name"
                    joinLabel="Join the call"
                    micLabel="Mic"
                    camLabel="Camera"
                  />
                </div>
              </div>
            </>
          ) : (
            <VideoConferenceComponent
              isHost={isHost}
              connectionDetails={connectionDetails}
              userChoices={preJoinChoices}
              roomName={props.roomName}
              onLeave={() => setLeft(true)}
              options={{
                codec: props.codec,
                hq: props.hq,
                singlePeerConnection: props.singlePeerConnection,
              }}
            />
          )}
        </div>
        {isHost ? <Copilot roomName={props.roomName} /> : null}
      </div>
    </main>
  );
}

function VideoConferenceComponent(props: {
  roomName: string;
  isHost: boolean;
  onLeave: () => void;
  userChoices: LocalUserChoices;
  connectionDetails: ConnectionDetails;
  options: {
    hq: boolean;
    codec: VideoCodec;
    singlePeerConnection: boolean;
  };
}) {
  const keyProvider = new ExternalE2EEKeyProvider();
  const { worker, e2eePassphrase } = useSetupE2EE();
  const e2eeEnabled = !!(e2eePassphrase && worker);

  const [e2eeSetupComplete, setE2eeSetupComplete] = React.useState(false);

  const roomOptions = React.useMemo((): RoomOptions => {
    let videoCodec: VideoCodec | undefined = props.options.codec ? props.options.codec : 'vp9';
    if (e2eeEnabled && (videoCodec === 'av1' || videoCodec === 'vp9')) {
      videoCodec = undefined;
    }
    const videoCaptureDefaults: VideoCaptureOptions = {
      deviceId: props.userChoices.videoDeviceId ?? undefined,
      resolution: props.options.hq ? VideoPresets.h2160 : VideoPresets.h720,
    };
    const publishDefaults: TrackPublishDefaults = {
      dtx: false,
      videoSimulcastLayers: props.options.hq
        ? [VideoPresets.h1080, VideoPresets.h720]
        : [VideoPresets.h540, VideoPresets.h216],
      red: !e2eeEnabled,
      videoCodec,
    };
    return {
      videoCaptureDefaults: videoCaptureDefaults,
      publishDefaults: publishDefaults,
      audioCaptureDefaults: {
        deviceId: props.userChoices.audioDeviceId ?? undefined,
      },
      adaptiveStream: true,
      dynacast: true,
      e2ee: keyProvider && worker && e2eeEnabled ? { keyProvider, worker } : undefined,
      singlePeerConnection: props.options.singlePeerConnection,
    };
  }, [props.userChoices, props.options.hq, props.options.codec]);

  const room = React.useMemo(() => new Room(roomOptions), []);

  React.useEffect(() => {
    if (e2eeEnabled) {
      keyProvider
        .setKey(decodePassphrase(e2eePassphrase))
        .then(() => {
          room.setE2EEEnabled(true).catch((e) => {
            if (e instanceof DeviceUnsupportedError) {
              alert(
                `You're trying to join an encrypted meeting, but your browser does not support it. Please update it to the latest version and try again.`,
              );
              console.error(e);
            } else {
              throw e;
            }
          });
        })
        .then(() => setE2eeSetupComplete(true));
    } else {
      setE2eeSetupComplete(true);
    }
  }, [e2eeEnabled, room, e2eePassphrase]);

  const connectOptions = React.useMemo((): RoomConnectOptions => {
    return {
      autoSubscribe: true,
    };
  }, []);

  React.useEffect(() => {
    room.on(RoomEvent.Disconnected, handleOnLeave);
    room.on(RoomEvent.EncryptionError, handleEncryptionError);
    room.on(RoomEvent.MediaDevicesError, handleError);

    if (e2eeSetupComplete) {
      room
        .connect(
          props.connectionDetails.serverUrl,
          props.connectionDetails.participantToken,
          connectOptions,
        )
        .catch((error) => {
          handleError(error);
        });
      if (props.userChoices.videoEnabled) {
        room.localParticipant.setCameraEnabled(true).catch((error) => {
          handleError(error);
        });
      }
      if (props.userChoices.audioEnabled) {
        room.localParticipant.setMicrophoneEnabled(true).catch((error) => {
          handleError(error);
        });
      }
    }
    return () => {
      room.off(RoomEvent.Disconnected, handleOnLeave);
      room.off(RoomEvent.EncryptionError, handleEncryptionError);
      room.off(RoomEvent.MediaDevicesError, handleError);
    };
  }, [e2eeSetupComplete, room, props.connectionDetails, props.userChoices]);

  const lowPowerMode = useLowCPUOptimizer(room);

  // Live notes for Josh's copilot: this browser turns what this person says into text (see lib/useLiveNotes.ts).
  useLiveNotes({ room, roomName: props.roomName, name: props.userChoices.username, enabled: true });

  // Phone / tablet / computer and which way it's turned, for Josh's WD Live bridge (see lib/useDeviceInfo.ts).
  useDeviceInfo(room);

  // Josh's OBS virtual camera at its real shape (tall for a phone client), not cropped to 16:9 (see lib/useVirtualCamShape.ts).
  useVirtualCamShape(room);

  const handleOnLeave = React.useCallback(() => props.onLeave(), [props.onLeave]);
  const handleError = React.useCallback((error: Error) => {
    console.error(error);
    toast.error(`Something went wrong with the call: ${error.message}`);
  }, []);
  const handleEncryptionError = React.useCallback((error: Error) => {
    console.error(error);
    alert(
      `Encountered an unexpected encryption error, check the console logs for details: ${error.message}`,
    );
  }, []);

  React.useEffect(() => {
    if (lowPowerMode) {
      console.warn('Low power mode enabled');
    }
  }, [lowPowerMode]);

  return (
    <div className="lk-room-container">
      <RoomContext.Provider value={room}>
        <KeyboardShortcuts />
        <VideoConference
          chatMessageFormatter={formatChatMessageLinks}
          SettingsComponent={SHOW_SETTINGS_MENU ? SettingsMenu : undefined}
        />
        <PracticeTag />
        <DebugMode />
        <RecordingIndicator />
        {props.isHost ? null : <WaitingOverlay room={props.roomName} />}
      </RoomContext.Provider>
    </div>
  );
}
