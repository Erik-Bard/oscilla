import type { Credit } from "./tracklist.ts";

export type Recent = {
  uri: string;
  name: string;
  label: string;
  artists: Credit[];
  imageUrl: string | null;
  likedSongs: boolean;
  artist: boolean;
  playedAt: string;
};
