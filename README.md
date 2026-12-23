<div align="center">

<img src=".github/assets/hero.svg" alt="oscilla: Your music, tuned your way." width="100%">

<br>

**A very opinionated music player for Windows and macOS.**

![Windows and macOS](https://img.shields.io/badge/platform-Windows%20%7C%20macOS-4338ca?style=flat-square&labelColor=0f0f23)
![Tauri 2](https://img.shields.io/badge/Tauri-2-7c83ff?style=flat-square&logo=tauri&logoColor=a5abff&labelColor=0f0f23)
![React 19](https://img.shields.io/badge/React-19-7c83ff?style=flat-square&logo=react&logoColor=a5abff&labelColor=0f0f23)

</div>

---

## <img src=".github/assets/equalizer.svg" height="20" alt=""> Opinionated by design

Oscilla doesn't try to be everything. It takes a stance on how listening should feel and
leaves out the rest: no feeds, no endless shelves of generated playlists. You get **your**
music, in one dark, focused window.

- **Your Library, nothing else.** Liked Songs, the playlists you made or collaborate on, and
  the albums you saved. Playlists you just follow and the provider's own generated mixes stay out.
- **Jump back in.** Home shows the playlists, albums, and Artists you were just playing.
- **Artists, cleanly.** Their own Discography and Popular songs, without the releases they
  only appear on.
- **One Shuffle to rule them all.** A single app-wide choice that's remembered between
  launches.
- **Keyboard first.** <kbd>Space</kbd> plays and pauses, <kbd>Ctrl</kbd>+<kbd>F</kbd>
  (<kbd>⌘</kbd>+<kbd>F</kbd> on macOS) searches the Library, arrow keys and <kbd>Enter</kbd> move through a Tracklist.
- **Built to feel alive.** Drifting oscilloscope traces, a live equalizer on whatever's playing,
  and soft motion throughout, all of which calms down when you ask for reduced motion.

## <img src="src-tauri/app-icon.svg" height="20" alt=""> Providers

Oscilla is a music player first; where the music comes from is a provider. Spotify is the
first one, and others such as YouTube may follow.

| Provider    | Status       | Notes                                                      |
| ----------- | ------------ | ---------------------------------------------------------- |
| **Spotify** | ✅ Supported | Requires Spotify Premium; plays in-app as a Connect device |
| YouTube     | Not yet      |                                                            |

## Platform support

In-app Spotify playback relies on the DRM built into each system's webview.

| Platform    | Status           | Webview and DRM         |
| ----------- | ---------------- | ----------------------- |
| **Windows** | ✅ Supported     | WebView2 with Widevine  |
| **macOS**   | ✅ Supported     | WKWebView with FairPlay |
| Linux       | ❌ Not supported |                         |

macOS support has been tested and verified on macOS 27.2.1 (Apple silicon)

## Develop

Requires Node and Rust ([Tauri prerequisites](https://v2.tauri.app/start/prerequisites/)).

To use the Spotify provider:

1. Create an app at [developer.spotify.com](https://developer.spotify.com/dashboard) with the
   redirect URI `http://127.0.0.1:43821/callback`.
2. Add your account to its user list.
3. Put its Client ID in a `.env` file (see `.env.example`).

```sh
npm install
npm run tauri dev    # run the app with hot reload
```

<details>
<summary><b>Other scripts</b></summary>

```sh
npm test               # unit tests
npm run lint           # ESLint + Clippy
npm run format         # Prettier + rustfmt
```

</details>

## Build a release

The Client ID is compiled into the binary, so the finished app needs no `.env` at runtime.
Pass it as the first argument to the build script:

```sh
node scripts/build.js <SPOTIFY_CLIENT_ID>
```

The build targets the machine it runs on and writes to `src-tauri/target/release/`:

| Platform | File                                          | What it is         |
| -------- | --------------------------------------------- | ------------------ |
| Windows  | `oscilla.exe`                                 | The standalone app |
| Windows  | `bundle/nsis/oscilla_<version>_x64-setup.exe` | The installer      |
| Windows  | `bundle/msi/oscilla_<version>_x64_en-US.msi`  | The MSI installer  |
| macOS    | `bundle/macos/oscilla.app`                    | The standalone app |
| macOS    | `bundle/dmg/oscilla_<version>_aarch64.dmg`    | The disk image     |

Anything after the Client ID is forwarded to `tauri build`. To build only the
executable and skip the bundles:

```sh
node scripts/build.js <SPOTIFY_CLIENT_ID> --no-bundle
```

## License

This project is source-available for personal use. Redistribution and
distribution of modified versions are not permitted.

See [LICENSE](./LICENSE.md) for details.

<div align="center">
<br>
<img src="src-tauri/app-icon.svg" width="48" alt="oscilla icon">
</div>
