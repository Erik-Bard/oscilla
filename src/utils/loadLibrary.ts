import { libraryKey, writeCached } from "./cache.ts";
import * as provider from "../provider.ts";
import type { LibraryItem } from "../types/library.ts";
import type { Listener } from "../types/session.ts";

async function fetchLibrary(listener: Listener) {
  const items = await provider.libraryItems(listener);
  void writeCached(libraryKey(listener.id), items);
  return items;
}

let fetchedThisLaunch:
  { listenerId: string; items: Promise<LibraryItem[]> } | undefined;

export function freshLibrary(listener: Listener, again = false) {
  if (again || fetchedThisLaunch?.listenerId !== listener.id) {
    const fetching = { listenerId: listener.id, items: fetchLibrary(listener) };
    fetching.items.catch(() => {
      if (fetchedThisLaunch === fetching) fetchedThisLaunch = undefined;
    });
    fetchedThisLaunch = fetching;
  }
  return fetchedThisLaunch.items;
}
