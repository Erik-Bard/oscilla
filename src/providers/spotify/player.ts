import { invoke } from "@tauri-apps/api/core";
import { spotifyFetch } from "./api.ts";
import { coverUrl } from "./mapping.ts";
import type { SpotifyImage } from "./types.ts";
import type { NowPlaying, PlaybackEvents } from "../../types/player.ts";

type SdkState = {
  paused: boolean;
  shuffle: boolean;
  position: number;
  duration: number;
  context: { uri: string | null };
  track_window: {
    current_track: {
      uri: string;
      name: string;
      album: { images: SpotifyImage[] };
      artists: { name: string; uri: string }[];
    };
  };
};

type SdkError = { message: string };

type SdkPlayer = {
  connect(): Promise<boolean>;
  disconnect(): void;
  activateElement(): Promise<void>;
  addListener(
    event: "ready" | "not_ready",
    callback: (device: { device_id: string }) => void,
  ): void;
  addListener(
    event: "player_state_changed",
    callback: (state: SdkState | null) => void,
  ): void;
  addListener(
    event:
      | "initialization_error"
      | "authentication_error"
      | "account_error"
      | "playback_error",
    callback: (error: SdkError) => void,
  ): void;
  togglePlay(): Promise<void>;
  previousTrack(): Promise<void>;
  nextTrack(): Promise<void>;
  seek(positionMs: number): Promise<void>;
  setVolume(volume: number): Promise<void>;
};

declare global {
  interface Window {
    onSpotifyWebPlaybackSDKReady?: () => void;
    Spotify?: {
      Player: new (options: {
        name: string;
        getOAuthToken: (callback: (token: string) => void) => void;
        volume: number;
        enableMediaSession: boolean;
      }) => SdkPlayer;
    };
  }
}

const PLAYBACK_FAILED = "Couldn't start playback. Try again.";
const PREMIUM_REQUIRED = "Oscilla requires Spotify Premium.";

let sdk: Promise<void> | undefined;

function loadSdk() {
  sdk ??= new Promise((resolve, reject) => {
    window.onSpotifyWebPlaybackSDKReady = resolve;
    const script = document.createElement("script");
    script.src = "https://sdk.scdn.co/spotify-player.js";
    script.onerror = () => {
      sdk = undefined;
      reject(new Error("sdk"));
    };
    document.head.append(script);
  });
  return sdk;
}

async function trackCount(contextUri: string) {
  const [, type, id] = contextUri.split(":");
  const path = contextUri.endsWith(":collection")
    ? "/me/tracks?limit=1"
    : type === "album"
      ? `/albums/${id}/tracks?limit=1`
      : `/playlists/${id}/items?limit=1&fields=total`;
  const res = await spotifyFetch(path);
  if (!res.ok) return null;
  const { total }: { total: number } = await res.json();
  return total;
}

function toNowPlaying(state: SdkState): NowPlaying {
  const track = state.track_window.current_track;
  return {
    contextUri: state.context.uri,
    trackUri: track.uri,
    name: track.name,
    artists: track.artists.map(({ name, uri }) => ({ name, uri })),
    imageUrl: coverUrl(track.album.images),
    paused: state.paused,
    durationMs: state.duration,
    positionMs: state.position,
    reportedAt: performance.now(),
  };
}

export function connectPlayback(volume: number, on: PlaybackEvents) {
  let disconnected = false;
  let player: SdkPlayer | null = null;
  let deviceId: string | null = null;

  loadSdk().then(
    () => {
      if (disconnected || !window.Spotify) return;
      const created = new window.Spotify.Player({
        name: "Oscilla",
        getOAuthToken: (callback) =>
          void invoke<string>("access_token", { forceRefresh: false }).then(
            callback,
          ),
        volume,
        enableMediaSession: true,
      });
      created.addListener("ready", ({ device_id }) => {
        deviceId = device_id;
      });
      created.addListener("not_ready", () => {
        deviceId = null;
      });
      created.addListener("player_state_changed", (state) => {
        on.nowPlaying(state && toNowPlaying(state));
        if (state) on.shuffle(state.shuffle);
      });
      const fail = () => on.error(PLAYBACK_FAILED);
      created.addListener("initialization_error", fail);
      created.addListener("authentication_error", fail);
      created.addListener("account_error", () => on.error(PREMIUM_REQUIRED));
      created.addListener("playback_error", fail);
      void created.connect();
      player = created;
    },
    () => on.error("Couldn't load Spotify's player. Check your connection."),
  );

  const sendShuffle = (state: boolean) =>
    spotifyFetch(`/me/player/shuffle?state=${state}&device_id=${deviceId}`, {
      method: "PUT",
    });

  const start = (shuffle: boolean, body: () => Promise<object>) => {
    if (!player || !deviceId)
      return on.error(
        "Oscilla is still connecting to Spotify. Try again in a moment.",
      );
    void player.activateElement();
    on.error(null);
    void (async () => {
      const res = await spotifyFetch(`/me/player/play?device_id=${deviceId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(await body()),
      });
      if (!res.ok) return on.error(PLAYBACK_FAILED);
      await sendShuffle(shuffle);
    })().catch(() => on.error(PLAYBACK_FAILED));
  };

  return {
    play: (
      contextUri: string,
      trackUri: string | undefined,
      shuffle: boolean,
    ) =>
      start(shuffle, async () => {
        let offset: object | undefined = trackUri
          ? { uri: trackUri }
          : undefined;
        const contextTakesOffset = !contextUri.startsWith("spotify:artist:");
        if (!offset && shuffle && contextTakesOffset) {
          const total = await trackCount(contextUri);
          if (total) offset = { position: Math.floor(Math.random() * total) };
        }
        return { context_uri: contextUri, offset };
      }),
    playTracks: (uris: string[], trackUri: string, shuffle: boolean) =>
      start(shuffle, async () => ({ uris, offset: { uri: trackUri } })),
    setShuffle: (state: boolean) => {
      if (deviceId) void sendShuffle(state);
    },
    togglePlay: () => void player?.togglePlay(),
    previous: () => void player?.previousTrack(),
    next: () => void player?.nextTrack(),
    seek: (positionMs: number) => void player?.seek(positionMs),
    setVolume: (next: number) => void player?.setVolume(next),
    disconnect: () => {
      disconnected = true;
      player?.disconnect();
      player = null;
      deviceId = null;
    },
  };
}
