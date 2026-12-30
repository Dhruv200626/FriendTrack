import { useState } from "react";

import {
  LocateFixed,
  Copy,
  ShieldCheck,
  Users,
  MapPin,
  Check,
  EyeOff
} from "lucide-react";

import Sidebar from "../components/Sidebar";
import LiveMap from "../components/LiveMap";

import API from "../services/api";

import "../styles/Dashboard.css";

function Dashboard({ user, setUser }) {

  const [collapsed, setCollapsed] = useState(false);

  const [activePage, setActivePage] =
    useState("Live Map");

  const [location, setLocation] = useState(null);

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");

  const [copied, setCopied] = useState(false);

  // =====================================
  // GET CURRENT LOCATION
  // =====================================

  const getCurrentLocation = () => {

    if (!navigator.geolocation) {

      setError("Geolocation is not supported");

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

        setActivePage("Live Map");

      },

      (error) => {

        switch (error.code) {

          case 1:
            setError(
              "Location permission denied. Allow location in your browser."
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

        setError("Logout failed. Try again.");

      }

    }

  };

  return (

    <div className="dashboard">

      {/* Sidebar */}

      <Sidebar
        user={user}
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        activePage={activePage}
        setActivePage={setActivePage}
        handleLogout={handleLogout}
      />

      {/* Main Content */}

      <main className="dashboard-main">

        {/* Header */}

        <header className="dashboard-header">

          <div>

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

        {/* Error */}

        {error && (

          <div
            className="dashboard-error"
            role="alert"
          >

            <span>{error}</span>

            <button onClick={() => setError("")}>
              ×
            </button>

          </div>

        )}

        {/* LIVE MAP PAGE */}

        {activePage === "Live Map" && (

          <div className="map-section">

            <LiveMap
              location={location}
              user={user}
              collapsed={collapsed}
            />

            {/* Location Button */}

            <button
              className="locate-btn"
              onClick={getCurrentLocation}
              disabled={loading}
            >

              <LocateFixed size={21} />

              {loading
                ? "Locating..."
                : "My Location"}

            </button>

            {/* Location Information */}

            <div className="location-card">

              <div className="location-icon">

                <MapPin size={24} />

              </div>

              <div className="location-details">

                <h3>
                  {location
                    ? "Your location"
                    : "Find your location"}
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
                  onClick={() => {
                    setLocation(null);
                  }}
                  title="Remove location marker"
                  aria-label="Remove location marker"
                >

                  <EyeOff size={20} />

                </button>

              )}

            </div>

          </div>

        )}

        {/* FRIENDS PAGE */}

        {activePage === "Friends" && (

          <div className="dashboard-content">

            <div className="profile-card">

              <div className="large-avatar">

                <Users size={38} />

              </div>

              <h2>Connect with friends</h2>

              <p>
                Share your Friend ID with people
                you trust.
              </p>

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

              <p>
                Friend requests will be available
                in the next phase.
              </p>

            </div>

          </div>

        )}

        {/* PROFILE PAGE */}

        {activePage === "Profile" && (

          <div className="dashboard-content">

            <div className="profile-card">

              <div className="large-avatar">

                {user.name.charAt(0).toUpperCase()}

              </div>

              <h2>{user.name}</h2>

              <p>{user.email}</p>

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