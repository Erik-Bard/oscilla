# Oscilla

An opinionated desktop music player. Browse your library and play music from the Provider you sign in with.

## Language

**Provider**:
The music service Oscilla plays from and that the Listener signs in with. Spotify is currently the only one.
_Avoid_: Service, integration, backend, source

**Listener**:
The one person signed in to Oscilla, identified by their profile at the Provider. Must have whatever plan the Provider requires for playback (Spotify Premium).
_Avoid_: User, account, customer

**Session**:
The span from a Listener signing in to signing out (or their access being revoked); it survives app restarts.
_Avoid_: Login, auth state

**Device**:
An endpoint that plays the Provider's audio: Oscilla itself, or another of the Provider's clients (desktop app, phone, speaker) it can hand playback to.
_Avoid_: Player, speaker, output

**Home**:
The screen a signed-in Listener lands on.
_Avoid_: Dashboard, main page

**Recent**:
A playlist, album (including singles and EPs), or Artist the Listener recently played from, so they can go back into it. Liked Songs counts as a playlist. Individual tracks and podcasts are never Recents.
_Avoid_: Recent item, history entry, recently played track

**Library**:
The playlists and albums the Listener has saved or made and can open: Liked Songs, playlists they own or collaborate on, and albums they saved. Playlists they merely follow from someone else, and the Provider's own generated playlists, are not in the Library.
_Avoid_: Collection, saved items, your music

**Library item**:
One playlist or album in the Library.
_Avoid_: Entry, tile

**Tracklist**:
The ordered songs of one playlist, album, or Liked Songs, together with its name, cover, and owner.
_Avoid_: Track list, song list, playlist page

**Artist**:
A performer credited on a track or album. The Listener can open one to browse their Discography and play them. The Provider picks which of the Artist's songs play and in what order.
_Avoid_: Band, performer, creator

**Discography**:
The albums and singles an Artist released. Releases they only appear on are not part of it.
_Avoid_: Releases, catalog, albums list

**Popular**:
Up to ten of an Artist's own songs, ranked the way the Provider ranks them in search, shown on the Artist's page. It is close to, but not the same as, the Provider's own top tracks.
_Avoid_: Top tracks, hits, most played

**Refresh**:
The Listener's request to reload a Tracklist or the Library from the Provider, replacing whatever Oscilla was showing.
_Avoid_: Reload, sync, update

**Now Playing**:
The track or episode currently loaded on Oscilla's own Device, whether playing or paused. Playback on other Devices is not Now Playing.
_Avoid_: Current song, current track

**Shuffle**:
The Listener's single, app-wide choice to play music in random order, applied to every playlist, album, and Artist they play and remembered between launches. It never applies to podcasts and is not offered while an episode is Now Playing.
_Avoid_: Shuffle mode, per-playlist shuffle

**Media keys**:
The keyboard's Play/Pause, Next, Previous and Stop keys. They control Now Playing even when Oscilla is in the background or minimized, and do the same as the matching buttons; Stop pauses. They do nothing in Oscilla while nothing is Now Playing, and when another app played media more recently, the operating system sends them there instead. Volume and mute keys stay with the operating system.
_Avoid_: Hotkeys, global shortcuts, special keys

**Up Next**:
The tracks the Provider will play after Now Playing, in the order it will play them.
_Avoid_: Queue, next tracks
