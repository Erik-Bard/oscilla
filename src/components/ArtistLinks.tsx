import { Fragment } from "react";
import * as provider from "../provider";
import type { Credit } from "../types/tracklist";

export function ArtistLinks({
  artists,
  onOpen,
}: {
  artists: Credit[];
  onOpen: (uri: string) => void;
}) {
  return artists.map(({ name, uri }, index) => (
    <Fragment key={`${index}:${name}`}>
      {index > 0 && ", "}
      {provider.isArtist(uri) ? (
        <button
          className="artist-link"
          onClick={(e) => {
            e.stopPropagation();
            onOpen(uri);
          }}
          onDoubleClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
        >
          {name}
        </button>
      ) : (
        name
      )}
    </Fragment>
  ));
}
