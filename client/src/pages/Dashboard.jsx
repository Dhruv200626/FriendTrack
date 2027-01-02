import { useEffect, useRef, useState } from "react";
import {
  AlertCircle, Check, CheckCircle, Clock, Copy, EyeOff, Fingerprint,
  LoaderCircle, LocateFixed, LogOut, Mail, MapPin, Search, ShieldCheck,
  UserCheck, UserPlus, Users, X
} from "lucide-react";

import Sidebar from "../components/Sidebar";
import LiveMap from "../components/LiveMap";
import Connections from "../components/Connections";
import api from "../services/api";
import "../styles/Dashboard.css";

const statuses = {
  request_sent: { label: "Request Sent", style: "pending", Icon: Clock },
  request_received: { label: "Request Received", style: "received", Icon: Mail },
  friends: { label: "Friends", style: "accepted", Icon: UserCheck }
};

function errorMessage(error, fallback) {
  const { status, data } = error.response ?? {};
  if (typeof data?.message === "string" && data.message) return data.message;
  if (status === 429) return "Too many requests. Try again in a minute.";
  if (status) return fallback + " (HTTP " + status + ")";
  if (error.request) return "Cannot reach FriendTrack. Check the server and your connection.";
  return fallback;
}

function FriendsPage({ user, setUser, idBox }) {
  const [friendId, setFriendId] = useState("");
  const [searchResult, setSearchResult] = useState(null);
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState(null);
  const [listVersion, setListVersion] = useState(0);

  const status = statuses[searchResult?.relationship];
  const showError = text => setMessage({ type: "error", text });

  async function searchFriend(event) {
    event.preventDefault();
    if (busy) return;
    const id = friendId.trim().toUpperCase();
    setMessage(null);
    setSearchResult(null);

    if (!/^FT-[0-9A-F]{12}$/.test(id)) {
      showError("Enter FT- followed by 12 digits or letters A–F.");
      return;
    }
    if (id === user.friendId) {
      showError("This is your own Friend ID.");
      return;
    }

    setBusy("search");
    try {
      const { data } = await api.get("/friends/search/" + encodeURIComponent(id));
      if (data?.success === false || typeof data?.user?.name !== "string" ||
          data.user.friendId !== id ||
          !(data.relationship === "none" || Object.hasOwn(statuses, data.relationship))) {
        showError(typeof data?.message === "string" ? data.message :
          "Unexpected search response. Check the API address in services/api.js.");
        return;
      }
      setSearchResult(data);
    } catch (error) {
      if (error.response?.status === 401) return setUser(null);
      showError(errorMessage(error, "Unable to search for this Friend ID."));
    } finally {
      setBusy("");
    }
  }

  async function sendFriendRequest() {
    if (busy || searchResult?.relationship !== "none") return;
    setBusy("send");
    setMessage(null);
    try {
      const { data } = await api.post("/friends/request", {
        friendId: searchResult.user.friendId
      });
      if (data?.success !== true) {
        showError(typeof data?.message === "string" ? data.message :
          "Could not confirm the request. Refresh the list before retrying.");
        return;
      }
      setSearchResult(null);
      setMessage({ type: "success", text: "Friend request sent to " + searchResult.user.name + "." });
      setListVersion(v => v + 1);
    } catch (error) {
      if (error.response?.status === 401) return setUser(null);
      if (error.response?.status === 409) {
        setSearchResult(null);
        setListVersion(v => v + 1);
      }
      showError(errorMessage(error, "Unable to send the friend request."));
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="dashboard-content friends-page">
      <div className="friends-container">
        <section className="search-card" aria-labelledby="friend-search-heading">
          <div className="section-heading">
            <div className="section-icon"><Users size={26} /></div>
            <div>
              <h2 id="friend-search-heading">Find Friends</h2>
              <p>Search using a unique Friend ID</p>
            </div>
          </div>

          <form className="friend-search" onSubmit={searchFriend} aria-busy={Boolean(busy)}>
            <div className="friend-input">
              <Search size={21} />
              <input
                type="text"
                placeholder="Enter Friend ID"
                aria-label="Friend ID"
                autoComplete="off"
                spellCheck={false}
                value={friendId}
                disabled={Boolean(busy)}
                onChange={event => {
                  setFriendId(event.target.value.toUpperCase());
                  setSearchResult(null);
                  setMessage(null);
                }}
              />
            </div>
            <button type="submit" className="search-btn" disabled={Boolean(busy)}>
              {busy === "search" ? <LoaderCircle size={20} className="spin-icon" /> : <Search size={20} />}
              {busy === "search" ? "Searching…" : "Search"}
            </button>
          </form>

          {message && (
            <div className={"friend-message " + message.type}
              role={message.type === "error" ? "alert" : "status"}>
              {message.type === "error" ? <AlertCircle size={20} /> : <CheckCircle size={20} />}
              <span>{message.text}</span>
            </div>
          )}

          {searchResult && (
            <div className="search-result" aria-live="polite">
              <div className="friend-user">
                <div className="friend-avatar">{searchResult.user.name.charAt(0).toUpperCase()}</div>
                <div className="friend-details">
                  <h3>{searchResult.user.name}</h3>
                  <p>{searchResult.user.friendId}</p>
                </div>
              </div>
              {status ? (
                <div className={"request-status " + status.style}>
                  <status.Icon size={17} /> {status.label}
                </div>
              ) : (
                <button type="button" className="add-friend-btn"
                  onClick={sendFriendRequest} disabled={Boolean(busy)}>
                  {busy === "send" ? <LoaderCircle size={18} className="spin-icon" /> : <UserPlus size={18} />}
                  {busy === "send" ? "Sending…" : "Add Friend"}
                </button>
              )}
            </div>
          )}
        </section>

        <section className="my-id-card" aria-labelledby="my-friend-id">
          <div className="section-heading">
            <div className="section-icon"><Fingerprint size={26} /></div>
            <div>
              <h2 id="my-friend-id">Your Friend ID</h2>
              <p>Share this ID with your friends</p>
            </div>
          </div>
          {idBox}
        </section>

        {/* Keep the lists outside both cards and their icons. Remount after sending. */}
        <Connections key={listVersion} api={api} />
      </div>
    </div>
  );
}

export default function Dashboard({ user, setUser }) {
  const [collapsed, setCollapsed] = useState(false);
  const [activePage, setActivePage] = useState("Live Map");
  const [location, setLocation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const copyTimer = useRef(null);

  useEffect(() => () => clearTimeout(copyTimer.current), []);

  if (!user) return null;
  const initial = user.name.charAt(0).toUpperCase();

  function getCurrentLocation() {
    if (loading) return;
    if (!navigator.geolocation) {
      setError("Geolocation is unavailable. Use HTTPS or localhost and a supported browser.");
      return;
    }
    setLoading(true);
    setError("");
    navigator.geolocation.getCurrentPosition(
      position => {
        const { latitude, longitude, accuracy } = position.coords;
        setLocation({ latitude, longitude, accuracy, timestamp: position.timestamp });
        setLoading(false);
      },
      problem => {
        const messages = {
          1: "Location permission denied. Allow location access in your browser to use this feature.",
          2: "Location unavailable.",
          3: "Location request timed out."
        };
        setError(messages[problem.code] || "Unable to get your location.");
        setLoading(false);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  }

  async function copyFriendId() {
    try {
      await navigator.clipboard.writeText(user.friendId);
      clearTimeout(copyTimer.current);
      setCopied(true);
      copyTimer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Unable to copy. Select the Friend ID and copy it manually.");
    }
  }

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await api.post("/auth/logout", {});
    } catch (error) {
      if (error.response?.status !== 401) {
        setError(errorMessage(error, "Logout failed. Please try again."));
        setLoggingOut(false);
        return;
      }
    }
    setLocation(null);
    setUser(null);
  }

  const idBox = (
    <div className="friend-id-box">
      <span>{user.friendId}</span>
      <button type="button" onClick={copyFriendId} aria-label="Copy Friend ID">
        {copied ? <Check size={19} /> : <Copy size={19} />}
        <span aria-live="polite">{copied ? "Copied!" : "Copy"}</span>
      </button>
    </div>
  );

  return (
    <div className="dashboard">
      <Sidebar
        user={user}
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        activePage={activePage}
        setActivePage={setActivePage}
        handleLogout={handleLogout}
      />

      <main className="dashboard-main">
        <header className="dashboard-header">
          <div className="header-title">
            <h1>{activePage}</h1>
            <p>Welcome back, {user.name}</p>
          </div>
          <div className="header-actions">
            <div className="privacy-status"><ShieldCheck size={18} /> Sharing Off</div>
            <button type="button" className="header-avatar"
              onClick={() => setActivePage("Profile")} aria-label="Open profile">
              {initial}
            </button>
          </div>
        </header>

        {error && (
          <div className="dashboard-error" role="alert">
            <AlertCircle size={20} />
            <span>{error}</span>
            <button type="button" onClick={() => setError("")} aria-label="Dismiss error">
              <X size={18} />
            </button>
          </div>
        )}

        {activePage === "Live Map" && (
          <div className="map-section">
            <LiveMap location={location} user={user} collapsed={collapsed} />
            <button type="button" className="locate-btn" onClick={getCurrentLocation} disabled={loading}>
              {loading ? <LoaderCircle size={21} className="spin-icon" /> : <LocateFixed size={21} />}
              {loading ? "Locating…" : "My Location"}
            </button>
            <div className="location-card">
              <div className="location-icon"><MapPin size={24} /></div>
              <div className="location-details" aria-live="polite">
                <h3>{location ? "Your Location" : "Find Your Location"}</h3>
                {location ? (
                  <>
                    <p>Accuracy: ±{Math.round(location.accuracy)} meters</p>
                    <p>Updated: {new Date(location.timestamp).toLocaleTimeString()}</p>
                  </>
                ) : <p>Click My Location to locate yourself</p>}
              </div>
              {location && (
                <button type="button" className="hide-location"
                  onClick={() => setLocation(null)} aria-label="Remove location marker">
                  <EyeOff size={20} />
                </button>
              )}
            </div>
          </div>
        )}

        {activePage === "Friends" && (
          <FriendsPage user={user} setUser={setUser} idBox={idBox} />
        )}

        {activePage === "Profile" && (
          <div className="dashboard-content">
            <section className="profile-card">
              <div className="large-avatar">{initial}</div>
              <h2>{user.name}</h2>
              <p className="profile-email">{user.email}</p>
              <div className="profile-divider" />
              <h4>Your Friend ID</h4>
              {idBox}
              <div className="privacy-status"><ShieldCheck size={18} />Location sharing is off</div>
              <button type="button" className="profile-logout" onClick={handleLogout} disabled={loggingOut}>
                <LogOut size={19} /> {loggingOut ? "Signing out…" : "Logout"}
              </button>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
