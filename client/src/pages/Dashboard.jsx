import { useState } from "react";

import {
  LocateFixed,
  Copy,
  ShieldCheck,
  Users,
  MapPin,
  Check,
  EyeOff,
  Search,
  UserPlus,
  UserCheck,
  Clock,
  Mail,
  LogOut,
  LoaderCircle,
  X,
  CheckCircle,
  AlertCircle,
  Fingerprint
} from "lucide-react";

import Sidebar from "../components/Sidebar";
import LiveMap from "../components/LiveMap";

import API from "../services/api";

import "../styles/Dashboard.css";

function Dashboard({ user, setUser }) {

  // =====================================
  // DASHBOARD STATES
  // =====================================

  const [collapsed, setCollapsed] = useState(false);

  const [activePage, setActivePage] =
    useState("Live Map");

  const [location, setLocation] = useState(null);

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");

  const [copied, setCopied] = useState(false);

  // =====================================
  // FRIEND STATES
  // =====================================

  const [friendId, setFriendId] = useState("");

  const [searchResult, setSearchResult] =
    useState(null);

  const [searchLoading, setSearchLoading] =
    useState(false);

  const [requestLoading, setRequestLoading] =
    useState(false);

  const [friendMessage, setFriendMessage] =
    useState("");

  const [messageType, setMessageType] =
    useState("");

  // =====================================
  // GET CURRENT LOCATION
  // =====================================

  const getCurrentLocation = () => {

    if (!navigator.geolocation) {

      setError(
        "Geolocation is not supported by your browser"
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

      (error) => {

        switch (error.code) {

          case 1:
            setError(
              "Location permission denied. Please allow location access."
            );
            break;

          case 2:
            setError("Location unavailable.");
            break;

          case 3:
            setError("Location request timed out.");
            break;

          default:
            setError("Unable to get your location.");

        }

        setLoading(false);

      },

      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0
      }

    );

  };

  // =====================================
  // COPY FRIEND ID
  // =====================================

  const copyFriendId = async () => {

    try {

      await navigator.clipboard.writeText(
        user.friendId
      );

      setCopied(true);

      setTimeout(() => {
        setCopied(false);
      }, 2000);

    } catch {

      setError("Unable to copy Friend ID.");

    }

  };

  // =====================================
  // SEARCH FRIEND
  // =====================================

  const searchFriend = async (e) => {

    e.preventDefault();

    if (searchLoading || requestLoading) return;

    const cleanFriendId =
      friendId.trim().toUpperCase();

    if (!cleanFriendId) {

      setFriendMessage("Please enter a Friend ID");

      setMessageType("error");

      return;
    }

    if (cleanFriendId === user.friendId) {

      setFriendMessage(
        "You cannot search your own Friend ID"
      );

      setMessageType("error");

      setSearchResult(null);

      return;
    }

    try {

      setSearchLoading(true);

      setFriendMessage("");

      setSearchResult(null);

      const response = await API.get(
        `/friends/search/${encodeURIComponent(
          cleanFriendId
        )}`
      );

      setSearchResult(response.data);

    } catch (error) {

      if (error.response?.status === 401) {
        setUser(null);
        return;
      }

      setFriendMessage(
        error.response?.data?.message ||
        "Unable to search friend"
      );

      setMessageType("error");

    } finally {

      setSearchLoading(false);

    }

  };

  // =====================================
  // SEND FRIEND REQUEST
  // =====================================

  const sendFriendRequest = async () => {

    if (
      !searchResult ||
      requestLoading ||
      searchResult.relationship !== "none"
    ) {
      return;
    }

    try {

      setRequestLoading(true);

      setFriendMessage("");

      const response = await API.post(
        "/friends/request",
        {
          friendId: searchResult.user.friendId
        }
      );

      setFriendMessage(response.data.message);

      setMessageType("success");

      setSearchResult((previous) => ({
        ...previous,
        relationship: "request_sent"
      }));

    } catch (error) {

      if (error.response?.status === 401) {
        setUser(null);
        return;
      }

      if (error.response?.status === 409) {
        setSearchResult(null);
      }

      setFriendMessage(
        error.response?.data?.message ||
        "Unable to send friend request"
      );

      setMessageType("error");

    } finally {

      setRequestLoading(false);

    }

  };

  // =====================================
  // LOGOUT
  // =====================================

  const handleLogout = async () => {

    try {

      await API.post("/auth/logout", {});

      setLocation(null);

      setUser(null);

    } catch (error) {

      if (error.response?.status === 401) {

        setUser(null);

      } else {

        setError("Logout failed. Please try again.");

      }

    }

  };

  // =====================================
  // DASHBOARD UI
  // =====================================

  return (

    <div className="dashboard">

      {/* SIDEBAR */}

      <Sidebar
        user={user}
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        activePage={activePage}
        setActivePage={setActivePage}
        handleLogout={handleLogout}
      />

      {/* MAIN CONTENT */}

      <main className="dashboard-main">

        {/* HEADER */}

        <header className="dashboard-header">

          <div className="header-title">

            <h1>{activePage}</h1>

            <p>Welcome back, {user.name}</p>

          </div>

          <div className="header-actions">

            <div className="privacy-status">

              <ShieldCheck size={18} />

              <span>Sharing Off</span>

            </div>

            <button
              className="header-avatar"
              onClick={() => setActivePage("Profile")}
              aria-label="Open profile"
            >

              {user.name.charAt(0).toUpperCase()}

            </button>

          </div>

        </header>

        {/* GLOBAL ERROR */}

        {error && (

          <div
            className="dashboard-error"
            role="alert"
          >

            <AlertCircle size={20} />

            <span>{error}</span>

            <button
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

            {/* LOCATION BUTTON */}

            <button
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

            {/* LOCATION INFORMATION */}

            <div className="location-card">

              <div className="location-icon">

                <MapPin size={24} />

              </div>

              <div className="location-details">

                <h3>

                  {location
                    ? "Your Location"
                    : "Find Your Location"}

                </h3>

                <p>

                  {location
                    ? "Accuracy: ±" +
                      Math.round(location.accuracy) +
                      " meters"
                    : "Click My Location to locate yourself"}

                </p>

                {location && (

                  <p>
                    Updated:{" "}
                    {new Date(
                      location.timestamp
                    ).toLocaleTimeString()}
                  </p>

                )}

              </div>

              {location && (

                <button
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

          <div className="dashboard-content">

            <div className="friends-container">

              {/* SEARCH CARD */}

              <div className="search-card">

                <div className="section-heading">

                  <div className="section-icon">

                    <Users size={26} />

                  </div>

                  <div>

                    <h2>Find Friends</h2>

                    <p>
                      Search using a unique Friend ID
                    </p>

                  </div>

                </div>

                {/* SEARCH FORM */}

                <form
                  className="friend-search"
                  onSubmit={searchFriend}
                >

                  <div className="friend-input">

                    <Search size={21} />

                    <input
                      type="text"
                      placeholder="Enter Friend ID"
                      aria-label="Friend ID"
                      value={friendId}
                      disabled={
                        searchLoading || requestLoading
                      }
                      onChange={(e) => {

                        setFriendId(
                          e.target.value.toUpperCase()
                        );

                        setSearchResult(null);

                        setFriendMessage("");

                      }}
                    />

                  </div>

                  <button
                    type="submit"
                    className="search-btn"
                    disabled={
                      searchLoading || requestLoading
                    }
                  >

                    {searchLoading ? (

                      <LoaderCircle
                        size={20}
                        className="spin-icon"
                      />

                    ) : (

                      <Search size={20} />

                    )}

                    {searchLoading
                      ? "Searching..."
                      : "Search"}

                  </button>

                </form>

                {/* SUCCESS AND ERROR MESSAGES */}

                {friendMessage && (

                  <div
                    className={`friend-message ${messageType}`}
                    role="status"
                  >

                    {messageType === "success"
                      ? <CheckCircle size={20} />
                      : <AlertCircle size={20} />
                    }

                    <span>{friendMessage}</span>

                  </div>

                )}

                {/* SEARCH RESULT */}

                {searchResult && (

                  <div className="search-result">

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

                    {/* ADD FRIEND */}

                    {searchResult.relationship ===
                      "none" && (

                      <button
                        className="add-friend-btn"
                        onClick={sendFriendRequest}
                        disabled={requestLoading}
                      >

                        {requestLoading ? (

                          <LoaderCircle
                            size={18}
                            className="spin-icon"
                          />

                        ) : (

                          <UserPlus size={18} />

                        )}

                        {requestLoading
                          ? "Sending..."
                          : "Add Friend"}

                      </button>

                    )}

                    {/* REQUEST SENT */}

                    {searchResult.relationship ===
                      "request_sent" && (

                      <div className="request-status pending">

                        <Clock size={17} />

                        Request Sent

                      </div>

                    )}

                    {/* ALREADY FRIENDS */}

                    {searchResult.relationship ===
                      "friends" && (

                      <div className="request-status accepted">

                        <UserCheck size={17} />

                        Friends

                      </div>

                    )}

                    {/* REQUEST RECEIVED */}

                    {searchResult.relationship ===
                      "request_received" && (

                      <div className="request-status received">

                        <Mail size={17} />

                        Request Received

                      </div>

                    )}

                  </div>

                )}

              </div>

              {/* YOUR FRIEND ID CARD */}

              <div className="my-id-card">

                <div className="section-heading">

                  <div className="section-icon">

                    <Fingerprint size={26} />

                  </div>

                  <div>

                    <h2>Your Friend ID</h2>

                    <p>
                      Share this ID with your friends
                    </p>

                  </div>

                </div>

                <div className="friend-id-box">

                  <span>{user.friendId}</span>

                  <button
                    onClick={copyFriendId}
                    aria-label="Copy Friend ID"
                  >

                    {copied
                      ? <Check size={21} />
                      : <Copy size={21} />
                    }

                    {copied ? "Copied!" : "Copy"}

                  </button>

                </div>

              </div>

            </div>

          </div>

        )}

        {/* ================================= */}
        {/* PROFILE PAGE */}
        {/* ================================= */}

        {activePage === "Profile" && (

          <div className="dashboard-content">

            <div className="profile-card">

              <div className="large-avatar">

                {user.name.charAt(0).toUpperCase()}

              </div>

              <h2>{user.name}</h2>

              <p className="profile-email">
                {user.email}
              </p>

              <div className="profile-divider"></div>

              <h4>Your Friend ID</h4>

              <div className="friend-id-box">

                <span>{user.friendId}</span>

                <button
                  onClick={copyFriendId}
                  aria-label="Copy Friend ID"
                >

                  {copied
                    ? <Check size={20} />
                    : <Copy size={20} />
                  }

                </button>

              </div>

              <div className="privacy-status">

                <ShieldCheck size={18} />

                Location sharing is off

              </div>

              <button
                className="profile-logout"
                onClick={handleLogout}
              >

                <LogOut size={19} />

                Logout

              </button>

            </div>

          </div>

        )}

      </main>

    </div>
  );
}

export default Dashboard;