import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import * as provider from "../provider";
import type { NowPlaying } from "../types/player";

type Playback = ReturnType<typeof provider.connectPlayback>;

type Player = {
  nowPlaying: NowPlaying | null;
  error: string | null;
  volume: number;
  shuffle: boolean;
  toggleShuffle: () => void;
  play: (contextUri: string, trackUri?: string) => void;
  playTracks: (uris: string[], trackUri: string) => void;
  togglePlay: () => void;
  previous: () => void;
  next: () => void;
  seek: (positionMs: number) => void;
  setVolume: (volume: number) => void;
  toggleMute: () => void;
};

const PlayerContext = createContext<Player | null>(null);

const SAVED_KEY = "oscilla.playback";
const SAVED_DEFAULTS = { volume: 0.7, unmutedVolume: 0.7, shuffle: false };

function loadSaved(): typeof SAVED_DEFAULTS {
  try {
    return {
      ...SAVED_DEFAULTS,
      ...JSON.parse(localStorage.getItem(SAVED_KEY) ?? "{}"),
    };
  } catch {
    return SAVED_DEFAULTS;
  }
}
function isTyping(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    target.closest("input, textarea, select, button, [contenteditable]") !==
      null
  );
}

export function PlayerProvider({ children }: { children: ReactNode }) {
  const [nowPlaying, setNowPlaying] = useState<NowPlaying | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved] = useState(loadSaved);
  const [volume, setVolumeState] = useState(saved.volume);
  const [unmutedVolume, setUnmutedVolume] = useState(saved.unmutedVolume);
  const [shuffle, setShuffle] = useState(saved.shuffle);
  const playback = useRef<Playback | null>(null);

  useEffect(() => {
    const connected = provider.connectPlayback(saved.volume, {
      nowPlaying: setNowPlaying,
      shuffle: setShuffle,
      error: setError,
    });
    playback.current = connected;
    const onKey = (event: KeyboardEvent) => {
      if (event.code !== "Space" || isTyping(event.target)) return;
      event.preventDefault();
      connected.togglePlay();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      connected.disconnect();
      playback.current = null;
    };
  }, [saved]);

  useEffect(() => {
    try {
      localStorage.setItem(
        SAVED_KEY,
        JSON.stringify({ volume, unmutedVolume, shuffle }),
      );
    } catch {}
  }, [volume, unmutedVolume, shuffle]);

  const play = (contextUri: string, trackUri?: string) =>
    playback.current?.play(contextUri, trackUri, shuffle);

  const playTracks = (uris: string[], trackUri: string) =>
    playback.current?.playTracks(uris, trackUri, shuffle);

  const toggleShuffle = () => {
    setShuffle(!shuffle);
    if (nowPlaying) playback.current?.setShuffle(!shuffle);
  };

  const seek = (positionMs: number) => {
    setNowPlaying(
      (prev) => prev && { ...prev, positionMs, reportedAt: performance.now() },
    );
    playback.current?.seek(positionMs);
  };

  const setVolume = (next: number) => {
    setVolumeState(next);
    playback.current?.setVolume(next);
  };

  const toggleMute = () => {
    if (volume > 0) setUnmutedVolume(volume);
    setVolume(volume > 0 ? 0 : unmutedVolume);
  };

  const value: Player = {
    nowPlaying,
    error,
    volume,
    shuffle,
    toggleShuffle,
    play,
    playTracks,
    togglePlay: () => playback.current?.togglePlay(),
    previous: () => playback.current?.previous(),
    next: () => playback.current?.next(),
    seek,
    setVolume,
    toggleMute,
  };

  return <PlayerContext value={value}>{children}</PlayerContext>;
}

export function usePlayer() {
  const player = useContext(PlayerContext);
  if (!player) throw new Error("usePlayer must be used inside PlayerProvider");
  return player;
}
