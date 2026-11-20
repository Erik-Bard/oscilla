import { libraryKey, readCached, writeCached } from "../../utils/cache.ts";
import { getJson, spotifyFetch } from "./api.ts";
import {
  albumLabel,
  candidates,
  coverUrl,
  credits,
  newestFirst,
} from "./mapping.ts";
import type {
  ApiArtist,
  ApiLookedUpPlaylist,
  Candidate,
  Play,
} from "./types.ts";
import type { LibraryItem } from "../../types/library.ts";
import type { Recent } from "../../types/recents.ts";
import type { Listener } from "../../types/session.ts";

const playlistsSeenThisSession = new Map<
  string,
  Promise<ApiLookedUpPlaylist | null>
>();

async function fetchPlaylist(id: string): Promise<ApiLookedUpPlaylist | null> {
  const res = await spotifyFetch(
    `/playlists/${id}?fields=name,images,collaborative,owner(id,display_name)`,
  );
  if (res.status === 403 || res.status === 404) return null;
  if (!res.ok) throw new Error(`playlist ${res.status}`);
  return res.json();
}

async function rememberedOrFetchedPlaylist(id: string) {
  const remembered = await readCached<ApiLookedUpPlaylist | null>(
    `lookup:${id}`,
  );
  if (remembered) return remembered.value;
  const playlist = await fetchPlaylist(id);
  void writeCached(`lookup:${id}`, playlist);
  return playlist;
}

function lookUpPlaylist(id: string) {
  let lookup = playlistsSeenThisSession.get(id);
  if (!lookup) {
    lookup = rememberedOrFetchedPlaylist(id);
    lookup.catch(() => playlistsSeenThisSession.delete(id));
    playlistsSeenThisSession.set(id, lookup);
  }
  return lookup;
}

async function resolve(
  candidate: Candidate,
  listener: Listener,
  library: LibraryItem[],
): Promise<Recent | null> {
  const base = {
    uri: candidate.uri,
    playedAt: candidate.playedAt,
    likedSongs: false,
    artist: false,
    artists: [],
  };
  switch (candidate.kind) {
    case "album": {
      const { album } = candidate;
      return {
        ...base,
        name: album.name,
        label: albumLabel(album.album_type),
        artists: credits(album.artists),
        imageUrl: coverUrl(album.images),
      };
    }
    case "artist": {
      const artist = await getJson<ApiArtist>(
        `/artists/${candidate.uri.split(":").pop()}`,
      ).catch(() => null);
      if (!artist) return null;
      return {
        ...base,
        name: artist.name,
        label: "Artist",
        imageUrl: coverUrl(artist.images),
        artist: true,
      };
    }
    case "likedSongs":
      return {
        ...base,
        name: "Liked Songs",
        label: `Playlist · ${listener.displayName}`,
        imageUrl: null,
        likedSongs: true,
      };
    case "playlist": {
      const inLibrary = library.find((item) => item.uri === candidate.uri);
      if (inLibrary)
        return {
          ...base,
          name: inLibrary.name,
          label: `${inLibrary.typeLabel} · ${inLibrary.by}`,
          imageUrl: inLibrary.imageUrl,
        };
      const playlist = await lookUpPlaylist(candidate.uri.split(":").pop()!);
      if (
        !playlist ||
        (playlist.owner.id !== listener.id && !playlist.collaborative)
      )
        return null;
      return {
        ...base,
        name: playlist.name,
        label: `Playlist · ${playlist.owner.display_name ?? "Spotify"}`,
        imageUrl: coverUrl(playlist.images ?? []),
      };
    }
  }
}

const STARTED_KEY = "oscilla.started";
const STARTED_LIMIT = 20;

function loadStarted(): Play[] {
  try {
    return JSON.parse(localStorage.getItem(STARTED_KEY) ?? "[]");
  } catch {
    return [];
  }
}

async function rememberCurrentPlay(): Promise<Play[]> {
  const started = loadStarted();
  const res = await spotifyFetch("/me/player/currently-playing");
  if (res.status !== 200) return started;
  const { context, item, timestamp } = await res.json();
  if (!context || !item?.album) return started;
  const { uri, name, album_type, images, artists } = item.album;
  const current: Play = {
    context: { type: context.type, uri: context.uri },
    track: { album: { uri, name, album_type, images, artists } },
    played_at: new Date(timestamp).toISOString(),
  };
  const updated = [
    current,
    ...started.filter((p) => p.context?.uri !== context.uri),
  ].slice(0, STARTED_LIMIT);
  try {
    localStorage.setItem(STARTED_KEY, JSON.stringify(updated));
  } catch {}
  return updated;
}

export async function recents(
  listener: Listener,
  count: number,
): Promise<Recent[]> {
  const res = await spotifyFetch("/me/player/recently-played?limit=50");
  if (!res.ok) throw new Error(`recently-played ${res.status}`);
  const { items }: { items: Play[] } = await res.json();
  const queue = candidates(
    newestFirst([...(await rememberCurrentPlay()), ...items]),
  );
  const library =
    (await readCached<LibraryItem[]>(libraryKey(listener.id)))?.value ?? [];
  const found: Recent[] = [];
  while (queue.length && found.length < count) {
    const batch = queue.splice(0, count - found.length);
    const resolved = await Promise.all(
      batch.map((c) => resolve(c, listener, library)),
    );
    found.push(...resolved.filter((r) => r !== null));
  }
  return found;
}
