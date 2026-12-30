import { useState } from "react";

import {
  MapPin,
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  Users,
  Navigation
} from "lucide-react";

import API from "../services/api";
import "../styles/Auth.css";

function Auth({ setUser }) {

  const [isLogin, setIsLogin] = useState(true);

  const [showPassword, setShowPassword] =
    useState(false);

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: ""
  });

  // Handle input changes
  const handleChange = (e) => {

    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });

    setError("");
  };

  // Switch between login and registration
  const switchMode = () => {

    setIsLogin(!isLogin);

    setError("");

    setShowPassword(false);

    setFormData({
      name: "",
      email: "",
      password: ""
    });
  };

  // Submit form
  const handleSubmit = async (e) => {

    e.preventDefault();

    if (loading) return;

    setLoading(true);
    setError("");

    try {

      const endpoint = isLogin
        ? "/auth/login"
        : "/auth/register";

      const payload = isLogin
        ? {
            email: formData.email,
            password: formData.password
          }
        : formData;

      await API.post(endpoint, payload);

      // Verify that the session cookie works
      const response = await API.get("/auth/me");

      setUser(response.data.user);

    } catch (error) {

      setError(
        error.response?.data?.message ||
        "Unable to connect to the server"
      );

    } finally {

      setLoading(false);

    }
  };

  return (

    <div className="auth-container">

      <div className="auth-card">

        {/* LEFT SIDE */}

        <div className="auth-left">

          <div className="brand">

            <div className="brand-icon">
              <MapPin size={26} />
            </div>

            <h2>FriendTrack</h2>

          </div>

          <div className="auth-content">

            <h1>
              {isLogin
                ? "Welcome back"
                : "Create account"}
            </h1>

            <p className="auth-description">

              {isLogin
                ? "Sign in to your FriendTrack account."
                : "Create your account and get your unique Friend ID."}

            </p>

            <form onSubmit={handleSubmit}>

              {/* Name */}

              {!isLogin && (

                <div className="form-group">

                  <label htmlFor="name">
                    Full Name
                  </label>

                  <div className="input-box">

                    <User size={19} />

                    <input
                      id="name"
                      type="text"
                      name="name"
                      placeholder="Enter your full name"
                      value={formData.name}
                      onChange={handleChange}
                      autoComplete="name"
                      minLength={2}
                      maxLength={60}
                      required
                    />

                  </div>

                </div>

              )}

              {/* Email */}

              <div className="form-group">

                <label htmlFor="email">
                  Email Address
                </label>

                <div className="input-box">

                  <Mail size={19} />

                  <input
                    id="email"
                    type="email"
                    name="email"
                    placeholder="Enter your email"
                    value={formData.email}
                    onChange={handleChange}
                    autoComplete="email"
                    required
                  />

                </div>

              </div>

              {/* Password */}

              <div className="form-group">

                <label htmlFor="password">
                  Password
                </label>

                <div className="input-box">

                  <Lock size={19} />

                  <input
                    id="password"
                    type={
                      showPassword
                        ? "text"
                        : "password"
                    }
                    name="password"
                    placeholder={
                      isLogin
                        ? "Enter your password"
                        : "Minimum 12 characters"
                    }
                    value={formData.password}
                    onChange={handleChange}
                    autoComplete={
                      isLogin
                        ? "current-password"
                        : "new-password"
                    }
                    minLength={isLogin ? 1 : 12}
                    required
                  />

                  <button
                    type="button"
                    className="eye-btn"
                    aria-label={
                      showPassword
                        ? "Hide password"
                        : "Show password"
                    }
                    onClick={() =>
                      setShowPassword(!showPassword)
                    }
                  >

                    {showPassword
                      ? <EyeOff size={19} />
                      : <Eye size={19} />
                    }

                  </button>

                </div>

              </div>

              {/* Error Message */}

              {error && (

                <div
                  className="error-message"
                  role="alert"
                >
                  {error}
                </div>

              )}

              {/* Submit Button */}

              <button
                type="submit"
                className="auth-btn"
                disabled={loading}
              >

                {loading
                  ? "Please wait..."
                  : isLogin
                  ? "Sign In"
                  : "Create Account"}

                {!loading && (
                  <ArrowRight size={20} />
                )}

              </button>

            </form>

            <div className="auth-switch">

              {isLogin
                ? "Don't have an account?"
                : "Already have an account?"}

              <button
                type="button"
                onClick={switchMode}
                disabled={loading}
              >

                {isLogin
                  ? "Create Account"
                  : "Sign In"}

              </button>

            </div>

          </div>

        </div>

        {/* RIGHT SIDE */}

        <div className="auth-right">

          <div className="map-grid"></div>

          <div className="right-content">

            <div className="floating-icon">
              <Navigation size={42} />
            </div>

            <h1>
              Stay connected.
              <br />
              Stay together.
            </h1>

            <p>
              A new way to meet your friends
              and share your location on your terms.
            </p>

            <div className="feature-list">

              <div className="feature">

                <Users size={22} />

                <span>Unique Friend ID</span>

              </div>

              <div className="feature">

                <ShieldCheck size={22} />

                <span>Private account access</span>

              </div>

              <div className="feature">

                <MapPin size={22} />

                <span>Live sharing coming soon</span>

              </div>

            </div>

          </div>

          <div className="circle circle-one"></div>

          <div className="circle circle-two"></div>

          <div className="circle circle-three"></div>

        </div>

      </div>

    </div>
  );
}

export default Auth;