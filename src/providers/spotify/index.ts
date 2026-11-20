import { API_ROOT, getJson, spotifyFetch } from "./api.ts";
import {
  albumTracks,
  coverUrl,
  fromAlbum,
  fromArtistAlbum,
  fromPlaylist,
  fromSavedTracks,
  libraryItems as toLibraryItems,
  playlistTracks,
  popularTracks,
  savedTracks,
} from "./mapping.ts";
import type {
  ApiAlbum,
  ApiArtist,
  ApiArtistAlbum,
  ApiLibraryPlaylist,
  ApiPage,
  ApiPlaylist,
  ApiSavedAlbum,
  ApiSavedTracks,
  ApiTrack,
} from "./types.ts";
import type { Album, Artist } from "../../types/artist.ts";
import type { LibraryItem } from "../../types/library.ts";
import type { Listener } from "../../types/session.ts";
import type { Track, Tracklist } from "../../types/tracklist.ts";

export { Logo } from "./Logo.tsx";
export { connectPlayback } from "./player.ts";
export { recents } from "./recents.ts";
export { isArtistUri as isArtist, likedSongsUri } from "./mapping.ts";

export const name = "Spotify";

const PAGE = 50;
const POPULAR_SEARCH_OFFSETS = [0, 10];

export function isUnavailable(error: unknown) {
  return (
    error instanceof Error &&
    (error.message === "403" || error.message === "404")
  );
}

async function loadAll<T>(path: string): Promise<T[]> {
  const first = await getJson<ApiPage<T>>(`${path}?limit=${PAGE}`);
  const offsets = [];
  for (let offset = PAGE; offset < first.total; offset += PAGE)
    offsets.push(offset);
  const rest = await Promise.all(
    offsets.map((offset) =>
      getJson<ApiPage<T>>(`${path}?limit=${PAGE}&offset=${offset}`),
    ),
  );
  return [first, ...rest].flatMap((page) => page.items);
}

export async function libraryItems(listener: Listener): Promise<LibraryItem[]> {
  const [playlists, albums] = await Promise.all([
    loadAll<ApiLibraryPlaylist>("/me/playlists"),
    loadAll<ApiSavedAlbum>("/me/albums"),
  ]);
  return toLibraryItems(listener, playlists, albums);
}

export async function firstTracklistPage(
  uri: string,
  listener: Listener,
): Promise<Tracklist> {
  const id = uri.split(":").pop();
  if (uri.endsWith(":collection"))
    return fromSavedTracks(
      await getJson<ApiSavedTracks>(
        `/me/tracks?limit=${PAGE}&market=from_token`,
      ),
      listener.displayName,
    );
  if (uri.startsWith("spotify:album:"))
    return fromAlbum(
      await getJson<ApiAlbum>(`/albums/${id}?market=from_token`),
    );
  return fromPlaylist(
    await getJson<ApiPlaylist>(`/playlists/${id}?market=from_token`),
  );
}

export async function moreTracks(
  list: Tracklist & { next: string },
): Promise<{ tracks: Track[]; next: string | null }> {
  const page = await getJson<ApiPage<never>>(list.next.replace(API_ROOT, ""));
  const offset = list.tracks.length;
  const tracks =
    list.kind === "album"
      ? albumTracks(page, offset)
      : list.kind === "playlist"
        ? playlistTracks(page, offset)
        : savedTracks(page, offset);
  return { tracks, next: page.next };
}

export async function artist(uri: string): Promise<Artist> {
  const found = await getJson<ApiArtist>(`/artists/${uri.split(":").pop()}`);
  return { name: found.name, imageUrl: coverUrl(found.images) };
}

export async function popular(
  uri: string,
  artistName: string,
  count: number,
): Promise<Track[]> {
  const query = encodeURIComponent(`artist:"${artistName}"`);
  const results = await Promise.all(
    POPULAR_SEARCH_OFFSETS.map((offset) =>
      getJson<{ tracks: ApiPage<ApiTrack> }>(
        `/search?q=${query}&type=track&limit=10&offset=${offset}&market=from_token`,
      ),
    ),
  );
  return popularTracks(
    results.map((r) => r.tracks),
    uri,
    count,
  );
}

export async function discographyPage(
  uri: string,
  offset: number,
  limit: number,
): Promise<{ total: number; albums: Album[] }> {
  const page = await getJson<ApiPage<ApiArtistAlbum>>(
    `/artists/${uri.split(":").pop()}/albums?include_groups=album,single&market=from_token&offset=${offset}&limit=${limit}`,
  );
  return { total: page.total, albums: page.items.map(fromArtistAlbum) };
}

export async function createPlaylist(
  playlistName: string,
): Promise<{ uri: string } | { error: string }> {
  const res = await spotifyFetch("/me/playlists", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: playlistName, public: false }),
  });
  if (res.status === 403)
    return { error: "Spotify doesn't let Oscilla create playlists yet." };
  if (!res.ok) return { error: "Couldn't create the playlist. Try again." };
  const { uri }: { uri: string } = await res.json();
  return { uri };
}
