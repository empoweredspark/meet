'use client';

import React from 'react';
import { decodePassphrase } from '@/lib/client-utils';
import { DebugMode } from '@/lib/Debug';
import { KeyboardShortcuts } from '@/lib/KeyboardShortcuts';
import { RecordingIndicator } from '@/lib/RecordingIndicator';
import { SettingsMenu } from '@/lib/SettingsMenu';
import { StartsIn, useWaitingInfo, WaitingOverlay } from '@/lib/Waiting';
import { StageView } from '@/lib/Stage';
import { Deck, usePages, useQuote, useShow } from '@/lib/Deck';
import { copyInvite, Door, useInvite } from '@/lib/Door';
import { useStage } from '@/lib/useStage';
import { justThePassword } from '@/lib/invite-text';
import { TalkNudge } from '@/lib/TalkNudge';
import { ConnectionDetails } from '@/lib/types';
import {
  Chat,
  ChatToggle,
  ConnectionStateToast,
  DisconnectButton,
  formatChatMessageLinks,
  LayoutContextProvider,
  LocalUserChoices,
  PreJoin,
  RoomAudioRenderer,
  RoomContext,
  StartMediaButton,
  TrackToggle,
  useCreateLayoutContext,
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
  Track,
  TrackPublishDefaults,
  VideoCaptureOptions,
} from 'livekit-client';
import { useSetupE2EE } from '@/lib/useSetupE2EE';
import { useLowCPUOptimizer } from '@/lib/usePerfomanceOptimiser';
import { companyFromRoom, HOST_NAME } from '@/lib/brand';
import { Wires } from '@/lib/Wires';
import { Logo } from '@/lib/Brand27';
import { Copilot } from '@/lib/Copilot';
import { useDeviceInfo } from '@/lib/useDeviceInfo';
import { useLiveNotes } from '@/lib/useLiveNotes';
import { PracticeButton, PracticeTag } from '@/lib/Practice';
import { CallReview } from '@/lib/Review';
import { AfterCall } from '@/lib/AfterCall';
import { isPracticeRoom } from '@/lib/personas';
import toast from 'react-hot-toast';

const CONN_DETAILS_ENDPOINT =
  process.env.NEXT_PUBLIC_CONN_DETAILS_ENDPOINT ?? '/api/connection-details';
const DOOR_ERRORS: Record<string, string> = {
  password: "That password isn't right. It's in the message Josh sent you, next to the link.",
  slow: 'Too many tries. Wait ten minutes, or ask Josh for the password.',
  name: 'Add your name first.',
  room: "That call link isn't right. Check the message Josh sent you.",
};
const SHOW_SETTINGS_MENU = process.env.NEXT_PUBLIC_SHOW_SETTINGS_MENU == 'true';

// The join button always works: pressing it with something missing blinks the empty box instead of doing nothing.
const alwaysReady = () => true;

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
  const [password, setPassword] = React.useState('');
  const [doorError, setDoorError] = React.useState('');
  const passwordBox = React.useRef<HTMLInputElement>(null);
  // The client's own name box, at the top with the password. (LiveKit's sits under the camera, where nobody saw it.)
  const [guestName, setGuestName] = React.useState('');
  const nameBox = React.useRef<HTMLInputElement>(null);
  // What's missing. `n` goes up on every press, so the boxes blink again each time.
  const [missing, setMissing] = React.useState({ name: false, password: false, n: 0 });
  const [knownHere, setKnownHere] = React.useState(false);
  React.useEffect(() => {
    if (!missing.n) return;
    const first = missing.name ? nameBox.current : passwordBox.current;
    first?.focus({ preventScroll: true });
    first?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    // Pressed again with it still empty: blink again.
    for (const box of [nameBox.current, passwordBox.current])
      box?.getAnimations?.().forEach((a) => {
        a.cancel();
        a.play();
      });
    // Only on a press, not while they type.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [missing.n]);
  React.useEffect(() => {
    try {
      setKnownHere(sessionStorage.getItem(`wd-in:${props.roomName}`) === '1');
    } catch {
      /* private mode: they just see the password box as usual */
    }
  }, [props.roomName]);
  React.useEffect(() => {
    if (!doorError || !passwordBox.current?.value) return;
    passwordBox.current?.scrollIntoView({ block: 'center' });
    passwordBox.current?.focus({ preventScroll: true });
  }, [doorError]);
  const invite = useInvite(props.roomName, isHost);
  const extras = React.useRef({
    website: '',
    business: '',
    password: '',
    isHost: false,
    guestName: '',
    knownHere: false,
  });
  extras.current = { website, business, password, isHost, guestName, knownHere };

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

  const handlePreJoinSubmit = React.useCallback(
    async (values: LocalUserChoices) => {
      setDoorError('');
      const me = extras.current;
      const name = me.isHost ? values.username : me.guestName.trim();
      const point = (gone: { name: boolean; password: boolean }) => {
        setMissing((m) => ({ ...gone, n: m.n + 1 }));
      };
      if (!me.isHost) {
        const gone = { name: !name, password: !me.password.trim() && !me.knownHere };
        if (gone.name || gone.password) return point(gone);
      }
      const resp = await fetch(CONN_DETAILS_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          room: props.roomName,
          name,
          password: extras.current.password,
          region: props.region,
        }),
      }).catch(() => null);
      const data = await resp?.json().catch(() => null);
      if (!resp?.ok || !data?.participantToken) {
        if (data?.reason === 'password' && !me.password.trim()) {
          setKnownHere(false);
          return point({ name: false, password: true });
        }
        setDoorError(
          DOOR_ERRORS[data?.reason as string] ?? "That didn't go through. Try again in a second.",
        );
        return;
      }
      if (!extras.current.isHost) {
        // Fire and forget: the brief is written in the background on wireddiff.ca.
        fetch('/api/brief', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          keepalive: true,
          body: JSON.stringify({
            room: props.roomName,
            name,
            website: extras.current.website,
            business: extras.current.business,
          }),
        }).catch(() => {});
      }
      try {
        sessionStorage.setItem(`wd-in:${props.roomName}`, '1');
      } catch {
        /* private mode */
      }
      setKnownHere(true);
      setMissing((m) => ({ name: false, password: false, n: m.n }));
      setPreJoinChoices({ ...values, username: name });
      setConnectionDetails(data);
    },
    [props.roomName, props.region],
  );
  const handlePreJoinError = React.useCallback((e: any) => console.error(e), []);

  const practice = isPracticeRoom(props.roomName);
  const company = practice ? null : companyFromRoom(props.roomName);
  const [left, setLeft] = React.useState(false);

  const title = practice ? (
    <>
      Practice <em>×</em> AI client
    </>
  ) : company ? (
    <>
      {HOST_NAME} <em>×</em> {company}
    </>
  ) : (
    <>Call with {HOST_NAME}</>
  );

  if (left) {
    return (
      <main className="wd-room" data-lk-theme="default">
        <Wires />
        <div className="wd-bye">
          <div className="wd-prejoin-inner">
            <p className="wd-prompt">Call ended</p>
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
                Rejoin
              </button>
              {isHost ? (
                <PracticeButton />
              ) : (
                <a
                  className="wd-btn wd-btn-pink"
                  href="https://wireddiff.ca"
                  style={{ textDecoration: 'none' }}
                >
                  wireddiff.ca <span aria-hidden>→</span>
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
          <Logo small />
          <span>{title}</span>
        </a>
        <div className="wd-row">
          {isHost ? <PracticeButton small /> : null}
          {isHost && !practice ? (
            <button
              className="wd-btn wd-btn-ghost wd-btn-s"
              onClick={() => copyInvite(invite)}
              title="Copies the link and the password together"
            >
              Copy invite{invite ? <span className="wd-pw"> · {invite.password}</span> : null}
            </button>
          ) : null}
        </div>
      </div>
      <div className="wd-room-body">
        <div className="wd-stage">
          {!inCall ? (
            <>
              <Wires />
              <div className="wd-prejoin">
                <div className={`wd-prejoin-inner${isHost ? '' : ' guest'}`}>
                  <div className="wd-prejoin-head">
                    <p className="wd-prompt">Your call with Josh</p>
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
                        : 'Add your name and the password, then join.'}
                    </p>
                    {hostChecked && !isHost ? <StartsIn info={waitInfo} /> : null}
                    {hostChecked && !isHost ? (
                      <div className="wd-extras">
                        <input
                          id="guest-name"
                          className={`wd-input${missing.name ? ' wd-missing' : ''}`}
                          placeholder="Your name"
                          aria-label="Your name"
                          autoComplete="name"
                          value={guestName}
                          ref={nameBox}
                          aria-invalid={missing.name}
                          onChange={(e) => {
                            setGuestName(e.target.value);
                            setMissing((m) => ({ ...m, name: false }));
                          }}
                        />
                        {missing.name ? (
                          <p className="wd-missing-say" role="alert">
                            Add your name here
                          </p>
                        ) : null}
                        <input
                          className={`wd-input wd-input-pw${missing.password ? ' wd-missing' : ''}`}
                          placeholder="Password (from Josh's message)"
                          aria-label="Call password"
                          autoComplete="off"
                          autoCapitalize="characters"
                          spellCheck={false}
                          value={password}
                          ref={passwordBox}
                          aria-invalid={Boolean(doorError) || missing.password}
                          onChange={(e) => {
                            setPassword(justThePassword(e.target.value));
                            setMissing((m) => ({ ...m, password: false }));
                          }}
                        />
                        {missing.password ? (
                          <p className="wd-missing-say" role="alert">
                            Add the password here. It&apos;s in the message Josh sent you.
                          </p>
                        ) : null}
                        {doorError ? (
                          <p className="wd-sheet-err" role="alert">
                            {doorError}
                          </p>
                        ) : null}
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
                        and saved to help Josh follow up. No video or audio is recorded.
                      </p>
                    ) : null}
                  </div>
                  <PreJoin
                    key={isHost ? 'host' : 'guest'}
                    defaults={preJoinDefaults}
                    onSubmit={handlePreJoinSubmit}
                    onError={handlePreJoinError}
                    userLabel="Your name"
                    joinLabel={
                      isHost
                        ? 'Join the call'
                        : !guestName.trim()
                          ? 'Add your name to join'
                          : !password.trim() && !knownHere
                            ? 'Add the password to join'
                            : 'Join the call'
                    }
                    onValidate={alwaysReady}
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
  const [inside, setInside] = React.useState(!props.connectionDetails.waiting);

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
    }
    return () => {
      room.off(RoomEvent.Disconnected, handleOnLeave);
      room.off(RoomEvent.EncryptionError, handleEncryptionError);
      room.off(RoomEvent.MediaDevicesError, handleError);
    };
  }, [e2eeSetupComplete, room, props.connectionDetails, props.userChoices]);

  // Camera and mic only come on once they're really in: Josh and anyone he already let in straight away, everyone
  // else when he opens the door. LiveKit enforces it; this just waits for the go-ahead.
  React.useEffect(() => {
    if (!inside || !e2eeSetupComplete) return;
    const { videoEnabled, audioEnabled } = props.userChoices;
    if (videoEnabled) room.localParticipant.setCameraEnabled(true).catch(handleError);
    if (audioEnabled) room.localParticipant.setMicrophoneEnabled(true).catch(handleError);
  }, [inside, e2eeSetupComplete, room]); // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => {
    const onPerm = () => {
      if (inside || !room.localParticipant.permissions?.canPublish) return;
      setInside(true);
      // So a reload or a dropped connection doesn't send them back to the waiting room.
      void fetch('/api/ticket', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ room: props.roomName }),
      }).catch(() => {});
    };
    room.on(RoomEvent.ParticipantPermissionsChanged, onPerm);
    return () => void room.off(RoomEvent.ParticipantPermissionsChanged, onPerm);
  }, [room, inside, props.roomName]);

  const lowPowerMode = useLowCPUOptimizer(room);

  // Live notes for Josh's copilot: this browser turns what this person says into text (see lib/useLiveNotes.ts).
  useLiveNotes({
    room,
    roomName: props.roomName,
    name: props.isHost ? 'Josh' : props.userChoices.username,
    enabled: inside,
  });

  // Phone / tablet / computer and which way it's turned, for Josh's WD Live bridge (see lib/useDeviceInfo.ts).
  useDeviceInfo(room);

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
        {inside ? (
          <InCall
            room={room}
            roomName={props.roomName}
            host={props.isHost}
            deckKey={props.connectionDetails.deckKey}
          />
        ) : (
          <WaitingOverlay room={props.roomName} />
        )}
        <DebugMode />
        <RecordingIndicator />
      </RoomContext.Provider>
    </div>
  );
}

/** The call itself: the stage, Josh's buttons under it (his page only), and the camera, mic, chat and leave bar. */
function InCall(props: { room: Room; roomName: string; host: boolean; deckKey?: string }) {
  const { room, roomName, host } = props;
  const api = useStage(room, host, props.deckKey);
  const layout = useCreateLayoutContext();
  const panel = layout.widget.state;
  const canShare =
    typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.getDisplayMedia);
  return (
    <LayoutContextProvider value={layout}>
      <div className="wd-call">
        <KeyboardShortcuts />
        <div className="wd-call-main">
          {host ? (
            <HostStage api={api} roomName={roomName} />
          ) : (
            <StageView api={api} host={false} />
          )}
          <PracticeTag />
          <div className="lk-control-bar wd-bar">
            <TrackToggle source={Track.Source.Microphone}>Mic</TrackToggle>
            <TrackToggle source={Track.Source.Camera}>Camera</TrackToggle>
            {!host && canShare ? (
              <TrackToggle
                source={Track.Source.ScreenShare}
                captureOptions={{ audio: false, selfBrowserSurface: 'exclude' }}
              >
                Share screen
              </TrackToggle>
            ) : null}
            <ChatToggle>Chat{panel?.unreadMessages ? ` (${panel.unreadMessages})` : ''}</ChatToggle>
            {SHOW_SETTINGS_MENU ? (
              <button
                className="lk-button"
                onClick={() => layout.widget.dispatch?.({ msg: 'toggle_settings' })}
              >
                Settings
              </button>
            ) : null}
            {host ? (
              <button
                className="lk-button wd-remote-btn"
                title="The same buttons on your phone. Sign in there once at call.wireddiff.ca/host."
                onClick={() =>
                  navigator.clipboard
                    .writeText('https://call.wireddiff.ca/remote')
                    .then(() =>
                      toast.success('On your phone, open call.wireddiff.ca/remote (copied)'),
                    )
                    .catch(() => toast('On your phone, open call.wireddiff.ca/remote'))
                }
              >
                Phone remote
              </button>
            ) : null}
            <DisconnectButton>Leave</DisconnectButton>
            <StartMediaButton />
          </div>
        </div>
        <Chat
          style={{ display: panel?.showChat ? 'grid' : 'none' }}
          messageFormatter={formatChatMessageLinks}
        />
        {SHOW_SETTINGS_MENU && panel?.showSettings ? (
          <div className="lk-settings-menu-modal">
            <SettingsMenu />
          </div>
        ) : null}
      </div>
      <RoomAudioRenderer />
      <ConnectionStateToast />
    </LayoutContextProvider>
  );
}

function HostStage({ api, roomName }: { api: ReturnType<typeof useStage>; roomName: string }) {
  const show = useShow(api, roomName);
  const pages = usePages(roomName, true);
  useQuote(roomName, api);
  return (
    <>
      <Door roomName={roomName} />
      <TalkNudge />
      <StageView
        api={api}
        host
        admin={show.admin}
        onBrowser={show.onBrowser}
        onBrowserFail={show.onBrowserFail}
      />
      <Deck api={api} pages={pages} roomName={roomName} />
    </>
  );
}
