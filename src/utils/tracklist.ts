import type { Credit } from "../types/tracklist.ts";

export function creditNames(artists: Credit[]) {
  return artists.map((a) => a.name).join(", ");
}

export function formatTotal(ms: number) {
  const minutes = Math.round(ms / 60_000);
  if (minutes < 60)
    return `${Math.floor(ms / 60_000)} min ${Math.floor((ms % 60_000) / 1000)} sec`;
  return `about ${Math.floor(minutes / 60)} hr ${minutes % 60} min`;
}

export function formatDuration(ms: number) {
  const seconds = Math.floor(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
