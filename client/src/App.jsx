import { useEffect, useState } from "react";

import {
  BrowserRouter,
  Routes,
  Route,
  Navigate
} from "react-router-dom";

import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import API from "./services/api";

function App() {

  const [user, setUser] = useState(null);

  const [loading, setLoading] = useState(true);

  const [serverError, setServerError] =
    useState(false);

  useEffect(() => {

    let active = true;

    const checkAuth = async () => {

      try {

        const response = await API.get("/auth/me");

        if (active) {
          setUser(response.data.user);
          setServerError(false);
        }

      } catch (error) {

        if (!active) return;

        if (error.response?.status === 401) {
          setUser(null);
          setServerError(false);
        } else {
          setServerError(true);
        }

      } finally {

        if (active) {
          setLoading(false);
        }

      }
    };

    checkAuth();

    const interval = setInterval(
      checkAuth,
      60000
    );

    return () => {
      active = false;
      clearInterval(interval);
    };

  }, []);

  // Loading screen
  if (loading) {

    return (
      <div className="loading-screen">
        <div className="loader"></div>
        <h2>FriendTrack</h2>
        <p>Checking your session...</p>
      </div>
    );

  }

  // Backend connection error
  if (serverError) {

    return (
      <div className="loading-screen">

        <h2>Unable to connect to server</h2>

        <button
          className="auth-btn"
          style={{ maxWidth: "180px" }}
          onClick={() => window.location.reload()}
        >
          Retry
        </button>

      </div>
    );

  }

  return (

    <BrowserRouter>

      <Routes>

        <Route
          path="/"
          element={
            user
              ? <Navigate to="/dashboard" replace />
              : <Auth setUser={setUser} />
          }
        />

        <Route
          path="/dashboard"
          element={
            user
              ? (
                <Dashboard
                  user={user}
                  setUser={setUser}
                />
              )
              : <Navigate to="/" replace />
          }
        />

        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />

      </Routes>

    </BrowserRouter>
  );
}

export default App;