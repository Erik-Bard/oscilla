import { forgetCached, readCached, writeCached } from "./cache.ts";
import { tracklistIsCurrent, reconciled } from "./freshness.ts";
import * as provider from "../provider.ts";
import type { Tracklist } from "../types/tracklist.ts";
import type { Listener } from "../types/session.ts";

function cacheKey(uri: string) {
  return `tracklist:${uri}`;
}

async function firstPage(uri: string, listener: Listener): Promise<Tracklist> {
  const list = await provider.firstTracklistPage(uri, listener);
  return { ...list, fetchedAt: Date.now() };
}

export function rememberTracklist(uri: string, list: Tracklist) {
  void writeCached(cacheKey(uri), list);
}

export async function openTracklist(
  uri: string,
  listener: Listener,
  show: (list: Tracklist) => void,
) {
  const cached = (await readCached<Tracklist>(cacheKey(uri)))?.value;
  if (cached) show(cached);
  if (cached && tracklistIsCurrent(cached, Date.now())) return;
  try {
    show(reconciled(cached, await firstPage(uri, listener)));
  } catch (error) {
    if (provider.isUnavailable(error)) void forgetCached(cacheKey(uri));
    if (!cached || provider.isUnavailable(error)) throw error;
  }
}

export function refreshTracklist(uri: string, listener: Listener) {
  return firstPage(uri, listener);
}

export async function loadMore(list: Tracklist): Promise<Tracklist> {
  if (!list.next) return list;
  const { tracks, next } = await provider.moreTracks({
    ...list,
    next: list.next,
  });
  return { ...list, tracks: [...list.tracks, ...tracks], next };
}
