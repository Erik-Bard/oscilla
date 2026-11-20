import type {
  ApiAlbum,
  ApiArtistAlbum,
  ApiArtistRef,
  ApiLibraryPlaylist,
  ApiPage,
  ApiPlaylist,
  ApiSavedAlbum,
  ApiSavedTracks,
  ApiTrack,
  Candidate,
  Play,
  PlaylistEntry,
  SpotifyImage,
} from "./types.ts";
import type { Album } from "../../types/artist.ts";
import type { LibraryItem } from "../../types/library.ts";
import type { Credit, Track, Tracklist } from "../../types/tracklist.ts";

type Owner = { id: string; displayName: string };

export function albumLabel(albumType: string) {
  if (albumType === "single") return "Single";
  if (albumType === "compilation") return "Compilation";
  return "Album";
}

export function coverUrl(images: SpotifyImage[]) {
  return (
    [...images].reverse().find((image) => (image.width ?? 0) >= 112)?.url ??
    images[0]?.url ??
    null
  );
}

export function credits(artists: ApiArtistRef[]): Credit[] {
  return artists.map((a) => ({ name: a.name, uri: a.uri ?? null }));
}

export function isArtistUri(uri: string | null): uri is string {
  return !!uri?.startsWith("spotify:artist:");
}

export function likedSongsUri(listener: Owner) {
  return `spotify:user:${listener.id}:collection`;
}

function toTrack(
  track: ApiTrack,
  addedAt: string | null,
  index: number,
  isLocal = false,
): Track {
  return {
    key: `${index}:${track.uri}`,
    uri: track.uri,
    name: track.name,
    artists: track.artists?.length
      ? credits(track.artists)
      : track.show
        ? [{ name: track.show.name, uri: null }]
        : [],
    album: track.album?.name ?? null,
    imageUrl: coverUrl(track.album?.images ?? track.images ?? []),
    addedAt,
    durationMs: track.duration_ms,
    playable: !isLocal && !track.is_local && track.is_playable !== false,
  };
}

export function popularTracks(
  pages: ApiPage<ApiTrack>[],
  artistUri: string,
  count: number,
) {
  const names = new Set<string>();
  return pages
    .flatMap((page) => page.items)
    .filter((track) => {
      const byArtist = track.artists?.some((a) => a.uri === artistUri);
      const name = track.name.toLowerCase();
      if (!byArtist || names.has(name)) return false;
      names.add(name);
      return true;
    })
    .slice(0, count)
    .map((track, i) => toTrack(track, null, i));
}

export function albumTracks(page: ApiPage<ApiTrack>, offset: number) {
  return page.items.map((track, i) => toTrack(track, null, offset + i));
}

export function playlistTracks(page: ApiPage<PlaylistEntry>, offset: number) {
  return page.items.flatMap((entry, i) => {
    const track = entry.track ?? entry.item;
    return track
      ? [toTrack(track, entry.added_at, offset + i, entry.is_local)]
      : [];
  });
}

export function savedTracks(page: ApiSavedTracks, offset: number) {
  return page.items.map((entry, i) =>
    toTrack(entry.track, entry.added_at, offset + i),
  );
}

export function fromAlbum(album: ApiAlbum): Tracklist {
  return {
    kind: "album",
    typeLabel: albumLabel(album.album_type),
    name: album.name,
    owner: album.artists.map((a) => a.name).join(", "),
    artists: credits(album.artists),
    ownerId: null,
    year: album.release_date.slice(0, 4),
    imageUrl: coverUrl(album.images),
    total: album.tracks.total,
    tracks: albumTracks(album.tracks, 0),
    next: album.tracks.next,
  };
}

export function fromPlaylist(playlist: ApiPlaylist): Tracklist {
  const page = playlist.tracks ?? playlist.items;
  return {
    kind: "playlist",
    typeLabel: playlist.public ? "Public Playlist" : "Playlist",
    name: playlist.name,
    owner: playlist.owner.display_name ?? "Spotify",
    ownerId: playlist.owner.id,
    year: null,
    imageUrl: coverUrl(playlist.images ?? []),
    total: page?.total ?? 0,
    tracks: page ? playlistTracks(page, 0) : [],
    next: page?.next ?? null,
    tracksHidden: !page,
    snapshotId: playlist.snapshot_id,
  };
}

export function fromSavedTracks(
  page: ApiSavedTracks,
  listenerName: string,
): Tracklist {
  return {
    kind: "likedSongs",
    typeLabel: "Playlist",
    name: "Liked Songs",
    owner: listenerName,
    ownerId: null,
    year: null,
    imageUrl: null,
    total: page.total,
    tracks: savedTracks(page, 0),
    next: page.next,
  };
}

export function fromArtistAlbum(album: ApiArtistAlbum): Album {
  return {
    uri: album.uri,
    name: album.name,
    label: `${album.release_date.slice(0, 4)} · ${albumLabel(album.album_type)}`,
    imageUrl: coverUrl(album.images),
  };
}

export function libraryItems(
  listener: Owner,
  playlists: ApiLibraryPlaylist[],
  albums: ApiSavedAlbum[],
): LibraryItem[] {
  return [
    {
      uri: likedSongsUri(listener),
      kind: "likedSongs",
      name: "Liked Songs",
      typeLabel: "Playlist",
      by: listener.displayName,
      imageUrl: null,
    },
    ...playlists.flatMap((p) =>
      p && (p.owner.id === listener.id || p.collaborative)
        ? [
            {
              uri: p.uri,
              kind: "playlist" as const,
              name: p.name,
              typeLabel: "Playlist",
              by: p.owner.display_name ?? "Spotify",
              imageUrl: coverUrl(p.images ?? []),
            },
          ]
        : [],
    ),
    ...albums.map(({ album }) => ({
      uri: album.uri,
      kind: "album" as const,
      name: album.name,
      typeLabel: albumLabel(album.album_type),
      by: album.artists.map((a) => a.name).join(", "),
      imageUrl: coverUrl(album.images),
    })),
  ];
}

export function candidates(plays: Play[]): Candidate[] {
  const seen = new Set<string>();
  const result: Candidate[] = [];
  for (const { context, played_at: playedAt, track } of plays) {
    if (!context || seen.has(context.uri)) continue;
    seen.add(context.uri);
    const played = { uri: context.uri, playedAt };
    if (context.type === "album") {
      result.push({ ...played, kind: "album", album: track.album });
    } else if (context.type === "playlist") {
      result.push({ ...played, kind: "playlist" });
    } else if (context.type === "artist") {
      result.push({ ...played, kind: "artist" });
    } else if (
      context.type === "collection" ||
      context.uri.endsWith(":collection")
    ) {
      result.push({ ...played, kind: "likedSongs" });
    }
  }
  return result;
}

export function newestFirst(plays: Play[]): Play[] {
  return [...plays].sort(
    (a, b) => Date.parse(b.played_at) - Date.parse(a.played_at),
  );
}
