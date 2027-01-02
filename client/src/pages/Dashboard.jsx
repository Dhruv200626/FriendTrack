import {
  useEffect,
  useRef,
  useState
} from "react";

import {
  AlertCircle,
  Bell,
  Check,
  CheckCircle,
  Clock,
  Copy,
  EyeOff,
  Fingerprint,
  LoaderCircle,
  LocateFixed,
  LogOut,
  Mail,
  MapPin,
  Search,
  ShieldCheck,
  UserCheck,
  UserPlus,
  Users,
  X
} from "lucide-react";

// ==========================================
// IMPORT COMPONENTS
// ==========================================

import Sidebar from "../components/Sidebar";

import LiveMap from "../components/LiveMap";

import Connections from "../components/Connections";

// ==========================================
// IMPORT SERVICES AND HOOKS
// ==========================================

import api from "../services/api";

import useFriendUpdates from "../hooks/useFriendUpdates";

// ==========================================
// IMPORT CSS
// ==========================================

import "../styles/Dashboard.css";

import "../styles/FriendUpdates.css";

// ==========================================
// FRIENDSHIP STATUS CONFIGURATION
// ==========================================

const statuses = {

  request_sent: {
    label: "Request Sent",
    style: "pending",
    Icon: Clock
  },

  request_received: {
    label: "Request Received",
    style: "received",
    Icon: Mail
  },

  friends: {
    label: "Friends",
    style: "accepted",
    Icon: UserCheck
  }

};

// ==========================================
// ERROR MESSAGE HANDLER
// ==========================================

function errorMessage(error, fallback) {

  const { status, data } = error.response ?? {};

  if (
    typeof data?.message === "string" &&
    data.message
  ) {
    return data.message;
  }

  if (status === 429) {
    return "Too many requests. Try again in a minute.";
  }

  if (status) {
    return `${fallback} (HTTP ${status})`;
  }

  if (error.request) {
    return "Cannot reach FriendTrack. Check your server and internet connection.";
  }

  return fallback;

}

// ==========================================
// FRIENDS PAGE COMPONENT
// ==========================================

function FriendsPage({
  user,
  setUser,
  idBox,
  feed
}) {

  // ========================================
  // FRIEND STATES
  // ========================================

  const [friendId, setFriendId] = useState("");

  const [searchResult, setSearchResult] =
    useState(null);

  const [busy, setBusy] = useState("");

  const [message, setMessage] = useState(null);

  // ========================================
  // REAL-TIME FRIENDSHIP STATUS
  // ========================================

  const incomingRequest =
    feed.groups?.incoming.find(
      (person) =>
        person.friendId ===
        searchResult?.user?.friendId
    );

  const sentRequest =
    feed.groups?.sent.find(
      (person) =>
        person.friendId ===
        searchResult?.user?.friendId
    );

  const existingFriend =
    feed.groups?.friends.find(
      (person) =>
        person.friendId ===
        searchResult?.user?.friendId
    );

  const relationship = existingFriend
    ? "friends"
    : incomingRequest
    ? "request_received"
    : sentRequest
    ? "request_sent"
    : feed.groups &&
      feed.groups !== searchResult?.snapshot
    ? "none"
    : searchResult?.relationship;

  const status = statuses[relationship];

  const showError = (text) => {

    setMessage({
      type: "error",
      text
    });

  };

  // ========================================
  // SEARCH FRIEND
  // ========================================

  async function searchFriend(event) {

    event.preventDefault();

    if (busy) return;

    const cleanFriendId =
      friendId.trim().toUpperCase();

    setMessage(null);

    setSearchResult(null);

    // Validate empty Friend ID

    if (!cleanFriendId) {

      showError("Please enter a Friend ID.");

      return;

    }

    // Validate Friend ID format

    if (!/^FT-[0-9A-F]{12}$/.test(cleanFriendId)) {

      showError(
        "Invalid Friend ID format. Example: FT-ABC123DEF456"
      );

      return;

    }

    // Prevent searching your own account

    if (cleanFriendId === user.friendId) {

      showError(
        "You cannot search your own Friend ID."
      );

      return;

    }

    setBusy("search");

    try {

      const { data } = await api.get(
        `/friends/search/${encodeURIComponent(
          cleanFriendId
        )}`
      );

      // Validate backend response

      if (
        data?.success === false ||
        typeof data?.user?.name !== "string" ||
        data.user.friendId !== cleanFriendId ||
        ![
          "none",
          "request_sent",
          "request_received",
          "friends"
        ].includes(data.relationship)
      ) {

        showError(
          typeof data?.message === "string"
            ? data.message
            : "Unexpected search response. Check your API configuration."
        );

        return;

      }

      setSearchResult({
        ...data,
        snapshot: feed.groups
      });

      // Synchronize latest friendship data

      feed.refresh();

    } catch (error) {

      if (error.response?.status === 401) {

        setUser(null);

        return;

      }

      showError(
        errorMessage(
          error,
          "Unable to search friend."
        )
      );

    } finally {

      setBusy("");

    }

  }

  // ========================================
  // SEND FRIEND REQUEST
  // ========================================

  async function sendFriendRequest() {

    if (
      busy ||
      !searchResult ||
      relationship !== "none"
    ) {
      return;
    }

    setBusy("send");

    setMessage(null);

    try {

      const { data } = await api.post(
        "/friends/request",
        {
          friendId: searchResult.user.friendId
        }
      );

      if (data?.success !== true) {

        showError(
          typeof data?.message === "string"
            ? data.message
            : "Unable to confirm friend request."
        );

        return;

      }

      setMessage({
        type: "success",
        text: `Friend request sent to ${searchResult.user.name}.`
      });

      setSearchResult(null);

      // Refresh incoming and outgoing requests

      feed.refresh();

    } catch (error) {

      if (error.response?.status === 401) {

        setUser(null);

        return;

      }

      if (error.response?.status === 409) {

        setSearchResult(null);

        feed.refresh();

      }

      showError(
        errorMessage(
          error,
          "Unable to send friend request."
        )
      );

    } finally {

      setBusy("");

    }

  }

  // ========================================
  // FRIENDS PAGE UI
  // ========================================

  return (

    <div className="dashboard-content friends-page">

      <div className="friends-container">

        {/* ================================= */}
        {/* SEARCH FRIEND CARD */}
        {/* ================================= */}

        <section
          className="search-card"
          aria-labelledby="friend-search-heading"
        >

          <div className="section-heading">

            <div className="section-icon">

              <Users size={26} />

            </div>

            <div>

              <h2 id="friend-search-heading">
                Find Friends
              </h2>

              <p>
                Search using a unique Friend ID
              </p>

            </div>

          </div>

          {/* SEARCH FORM */}

          <form
            className="friend-search"
            onSubmit={searchFriend}
            aria-busy={Boolean(busy)}
          >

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
                onChange={(event) => {

                  setFriendId(
                    event.target.value.toUpperCase()
                  );

                  setSearchResult(null);

                  setMessage(null);

                }}
              />

            </div>

            <button
              type="submit"
              className="search-btn"
              disabled={Boolean(busy)}
            >

              {busy === "search" ? (

                <LoaderCircle
                  size={20}
                  className="spin-icon"
                />

              ) : (

                <Search size={20} />

              )}

              {busy === "search"
                ? "Searching..."
                : "Search"}

            </button>

          </form>

          {/* ================================= */}
          {/* SUCCESS AND ERROR MESSAGES */}
          {/* ================================= */}

          {message && (

            <div
              className={`friend-message ${message.type}`}
              role={
                message.type === "error"
                  ? "alert"
                  : "status"
              }
            >

              {message.type === "error" ? (

                <AlertCircle size={20} />

              ) : (

                <CheckCircle size={20} />

              )}

              <span>{message.text}</span>

            </div>

          )}

          {/* ================================= */}
          {/* SEARCH RESULT */}
          {/* ================================= */}

          {searchResult && (

            <div
              className="search-result"
              aria-live="polite"
            >

              <div className="friend-user">

                <div className="friend-avatar">

                  {searchResult.user.name
                    .charAt(0)
                    .toUpperCase()}

                </div>

                <div className="friend-details">

                  <h3>
                    {searchResult.user.name}
                  </h3>

                  <p>
                    {searchResult.user.friendId}
                  </p>

                </div>

              </div>

              {/* FRIENDSHIP STATUS */}

              {status ? (

                <div
                  className={`request-status ${status.style}`}
                >

                  <status.Icon size={17} />

                  {status.label}

                </div>

              ) : (

                <button
                  type="button"
                  className="add-friend-btn"
                  onClick={sendFriendRequest}
                  disabled={Boolean(busy)}
                >

                  {busy === "send" ? (

                    <LoaderCircle
                      size={18}
                      className="spin-icon"
                    />

                  ) : (

                    <UserPlus size={18} />

                  )}

                  {busy === "send"
                    ? "Sending..."
                    : "Add Friend"}

                </button>

              )}

            </div>

          )}

        </section>

        {/* ================================= */}
        {/* YOUR FRIEND ID CARD */}
        {/* ================================= */}

        <section
          className="my-id-card"
          aria-labelledby="my-friend-id"
        >

          <div className="section-heading">

            <div className="section-icon">

              <Fingerprint size={26} />

            </div>

            <div>

              <h2 id="my-friend-id">
                Your Friend ID
              </h2>

              <p>
                Share this ID with your friends
              </p>

            </div>

          </div>

          {idBox}

        </section>

        {/* ================================= */}
        {/* REAL-TIME CONNECTIONS */}
        {/* ================================= */}

        <Connections
          feed={feed}
          setUser={setUser}
          onChange={() => {

            setSearchResult(null);

            setMessage(null);

          }}
        />

      </div>

    </div>

  );

}

// ==========================================
// MAIN DASHBOARD COMPONENT
// ==========================================

export default function Dashboard({
  user,
  setUser
}) {

  // ========================================
  // DASHBOARD STATES
  // ========================================

  const [collapsed, setCollapsed] =
    useState(false);

  const [activePage, setActivePage] =
    useState("Live Map");

  const [location, setLocation] =
    useState(null);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const [copied, setCopied] =
    useState(false);

  const [loggingOut, setLoggingOut] =
    useState(false);

  const copyTimer = useRef(null);

  // ========================================
  // REAL-TIME FRIEND UPDATES
  // ========================================

  const feed = useFriendUpdates(
    user?.friendId,
    setUser
  );

  const pending =
    feed.groups?.incoming.length ?? 0;

  // ========================================
  // OPEN NOTIFICATIONS
  // ========================================

  function openRequests() {

    setActivePage("Friends");

    requestAnimationFrame(() => {

      document
        .querySelector(".dashboard .connections")
        ?.scrollIntoView({
          block: "nearest",
          behavior: "smooth"
        });

    });

  }

  // ========================================
  // CLEANUP TIMERS
  // ========================================

  useEffect(() => {

    return () => {

      clearTimeout(copyTimer.current);

    };

  }, []);

  if (!user) return null;

  const initial =
    user.name.charAt(0).toUpperCase();

  // ========================================
  // GET CURRENT LOCATION
  // ========================================

  function getCurrentLocation() {

    if (loading) return;

    if (!navigator.geolocation) {

      setError(
        "Geolocation is not supported by your browser."
      );

      return;

    }

    setLoading(true);

    setError("");

    navigator.geolocation.getCurrentPosition(

      (position) => {

        const {
          latitude,
          longitude,
          accuracy
        } = position.coords;

        setLocation({

          latitude,
          longitude,
          accuracy,
          timestamp: position.timestamp

        });

        setLoading(false);

      },

      (problem) => {

        const messages = {

          1: "Location permission denied. Please allow location access.",

          2: "Location unavailable.",

          3: "Location request timed out."

        };

        setError(
          messages[problem.code] ||
            "Unable to get your location."
        );

        setLoading(false);

      },

      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0
      }

    );

  }

  // ========================================
  // COPY FRIEND ID
  // ========================================

  async function copyFriendId() {

    try {

      await navigator.clipboard.writeText(
        user.friendId
      );

      clearTimeout(copyTimer.current);

      setCopied(true);

      copyTimer.current = setTimeout(() => {

        setCopied(false);

      }, 2000);

    } catch {

      setError(
        "Unable to copy Friend ID. Please copy it manually."
      );

    }

  }

  // ========================================
  // LOGOUT
  // ========================================

  async function handleLogout() {

    if (loggingOut) return;

    setLoggingOut(true);

    try {

      await api.post("/auth/logout", {});

    } catch (error) {

      if (error.response?.status !== 401) {

        setError(
          errorMessage(
            error,
            "Logout failed. Please try again."
          )
        );

        setLoggingOut(false);

        return;

      }

    }

    setLocation(null);

    setUser(null);

  }

  // ========================================
  // REUSABLE FRIEND ID BOX
  // ========================================

  const idBox = (

    <div className="friend-id-box">

      <span>{user.friendId}</span>

      <button
        type="button"
        onClick={copyFriendId}
        aria-label="Copy Friend ID"
      >

        {copied ? (

          <Check size={19} />

        ) : (

          <Copy size={19} />

        )}

        <span aria-live="polite">

          {copied ? "Copied!" : "Copy"}

        </span>

      </button>

    </div>

  );

  // ========================================
  // DASHBOARD UI
  // ========================================

  return (

    <div className="dashboard">

      {/* ================================= */}
      {/* SIDEBAR */}
      {/* ================================= */}

      <Sidebar
        user={user}
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        activePage={activePage}
        setActivePage={setActivePage}
        handleLogout={handleLogout}
      />

      {/* ================================= */}
      {/* MAIN CONTENT */}
      {/* ================================= */}

      <main className="dashboard-main">

        {/* ================================= */}
        {/* HEADER */}
        {/* ================================= */}

        <header className="dashboard-header">

          <div className="header-title">

            <h1>{activePage}</h1>

            <p>
              Welcome back, {user.name}
            </p>

          </div>

          <div className="header-actions">

            {/* NOTIFICATION BELL */}

            <button
              type="button"
              className="ft-bell"
              onClick={openRequests}
              aria-label={`${pending} pending friend requests`}
              title="Friend requests"
            >

              <Bell size={21} />

              {pending > 0 && (

                <span>
                  {pending > 99
                    ? "99+"
                    : pending}
                </span>

              )}

            </button>

            {/* PRIVACY STATUS */}

            <div className="privacy-status">

              <ShieldCheck size={18} />

              <span>Sharing Off</span>

            </div>

            {/* PROFILE AVATAR */}

            <button
              type="button"
              className="header-avatar"
              onClick={() =>
                setActivePage("Profile")
              }
              aria-label="Open profile"
            >

              {initial}

            </button>

          </div>

        </header>

        {/* ================================= */}
        {/* REAL-TIME NOTIFICATIONS */}
        {/* ================================= */}

        <div
          className="ft-notices"
          role="status"
          aria-live="polite"
        >

          {feed.notice && (

            <button
              type="button"
              onClick={openRequests}
            >

              <Bell size={18} />

              {feed.notice}

            </button>

          )}

        </div>

        {/* ================================= */}
        {/* GLOBAL ERROR */}
        {/* ================================= */}

        {error && (

          <div
            className="dashboard-error"
            role="alert"
          >

            <AlertCircle size={20} />

            <span>{error}</span>

            <button
              type="button"
              onClick={() => setError("")}
              aria-label="Dismiss error"
            >

              <X size={18} />

            </button>

          </div>

        )}

        {/* ================================= */}
        {/* LIVE MAP PAGE */}
        {/* ================================= */}

        {activePage === "Live Map" && (

          <div className="map-section">

            <LiveMap
              location={location}
              user={user}
              collapsed={collapsed}
            />

            {/* MY LOCATION BUTTON */}

            <button
              type="button"
              className="locate-btn"
              onClick={getCurrentLocation}
              disabled={loading}
            >

              {loading ? (

                <LoaderCircle
                  size={21}
                  className="spin-icon"
                />

              ) : (

                <LocateFixed size={21} />

              )}

              {loading
                ? "Locating..."
                : "My Location"}

            </button>

            {/* LOCATION INFORMATION CARD */}

            <div className="location-card">

              <div className="location-icon">

                <MapPin size={24} />

              </div>

              <div
                className="location-details"
                aria-live="polite"
              >

                <h3>

                  {location
                    ? "Your Location"
                    : "Find Your Location"}

                </h3>

                {location ? (

                  <>

                    <p>
                      Accuracy: ±
                      {Math.round(location.accuracy)}
                      {" "}meters
                    </p>

                    <p>
                      Updated:{" "}

                      {new Date(
                        location.timestamp
                      ).toLocaleTimeString()}

                    </p>

                  </>

                ) : (

                  <p>
                    Click My Location to locate yourself
                  </p>

                )}

              </div>

              {/* REMOVE LOCATION MARKER */}

              {location && (

                <button
                  type="button"
                  className="hide-location"
                  onClick={() => setLocation(null)}
                  title="Remove marker"
                  aria-label="Remove location marker"
                >

                  <EyeOff size={20} />

                </button>

              )}

            </div>

          </div>

        )}

        {/* ================================= */}
        {/* FRIENDS PAGE */}
        {/* ================================= */}

        {activePage === "Friends" && (

          <FriendsPage
            user={user}
            setUser={setUser}
            idBox={idBox}
            feed={feed}
          />

        )}

        {/* ================================= */}
        {/* PROFILE PAGE */}
        {/* ================================= */}

        {activePage === "Profile" && (

          <div className="dashboard-content">

            <section className="profile-card">

              {/* PROFILE AVATAR */}

              <div className="large-avatar">

                {initial}

              </div>

              {/* USER DETAILS */}

              <h2>{user.name}</h2>

              <p className="profile-email">

                {user.email}

              </p>

              <div className="profile-divider" />

              {/* FRIEND ID */}

              <h4>Your Friend ID</h4>

              {idBox}

              {/* PRIVACY STATUS */}

              <div className="privacy-status">

                <ShieldCheck size={18} />

                Location sharing is off

              </div>

              {/* LOGOUT BUTTON */}

              <button
                type="button"
                className="profile-logout"
                onClick={handleLogout}
                disabled={loggingOut}
              >

                <LogOut size={19} />

                {loggingOut
                  ? "Signing out..."
                  : "Logout"}

              </button>

            </section>

          </div>

        )}

      </main>

    </div>

  );

}