import "./App.css";
import { useSession } from "./context/session";
import { Home } from "./pages/Home";
import { PlayerProvider } from "./context/player";
import { Wallpaper } from "./components/Wallpaper";
import * as provider from "./provider";

function Landing() {
  const session = useSession();
  return (
    <div className="stage">
      <h1 className="wordmark">oscilla</h1>
      <p className="tagline">A very opinionated music player.</p>
      {session.status === "signingIn" ? (
        <div className="waiting" role="status">
          <p>Waiting for {provider.name}… finish signing in in your browser.</p>
          <button className="link" onClick={session.cancelSignIn}>
            Cancel
          </button>
        </div>
      ) : (
        <button className="spotify-button" onClick={session.signIn}>
          <provider.Logo />
          Sign in with {provider.name}
        </button>
      )}
      <p className="error" role="alert">
        {session.status === "signedOut" && session.error}
      </p>
    </div>
  );
}

function App() {
  const session = useSession();
  return (
    <main>
      <Wallpaper />
      {session.status === "restoring" ? null : session.status === "signedIn" ? (
        <PlayerProvider>
          <Home listener={session.listener} signOut={session.signOut} />
        </PlayerProvider>
      ) : (
        <Landing />
      )}
    </main>
  );
}

export default App;
