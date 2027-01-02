import {
  useCallback,
  useEffect,
  useRef,
  useState
} from "react";

import { io } from "socket.io-client";

import api from "../services/api";

// Validate API response

function validGroups(data) {

  return ["incoming", "sent", "friends"].every(
    (group) =>
      Array.isArray(data?.[group]) &&
      data[group].every(
        (person) =>
          typeof person?.id === "string" &&
          typeof person.name === "string" &&
          typeof person.friendId === "string"
      )
  );

}

export default function useFriendUpdates(
  account,
  setUser
) {

  const [groups, setGroups] = useState(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [notice, setNotice] = useState("");

  const [live, setLive] = useState(false);

  const reload = useRef(null);

  const refresh = useCallback(() => {
    reload.current?.();
  }, []);

  useEffect(() => {

    if (!account) return;

    let closed = false;
    let loadingNow = false;
    let again = false;
    let previous = null;

    let debounce;
    let timer;

    const controller = new AbortController();

    setGroups(null);
    setNotice("");
    setLive(false);

    // ======================================
    // LOAD FRIENDS AND REQUESTS
    // ======================================

    async function load() {

      if (closed) return;

      if (loadingNow) {
        again = true;
        return;
      }

      loadingNow = true;

      setLoading(true);

      try {

        const { data } = await api.get(
          "/friends/connections",
          {
            signal: controller.signal
          }
        );

        if (closed) return;

        if (!validGroups(data)) {
          throw new Error(
            "Unexpected friends response"
          );
        }

        // Detect new notifications

        if (previous) {

          const incoming = data.incoming.find(
            (person) =>
              !previous.incoming.some(
                (old) => old.id === person.id
              )
          );

          const accepted = data.friends.find(
            (person) =>
              previous.sent.some(
                (old) => old.id === person.id
              )
          );

          const text = incoming
            ? `${incoming.name} sent you a friend request.`
            : accepted
            ? `${accepted.name} accepted your friend request.`
            : "";

          if (text) {

            setNotice(text);

            clearTimeout(timer);

            timer = setTimeout(() => {
              setNotice("");
            }, 5500);

          } else if (
            previous.incoming.some(
              (person) =>
                !data.incoming.some(
                  (old) => old.id === person.id
                )
            )
          ) {
            setNotice("");
          }

        }

        previous = data;

        setGroups(data);

        setError("");

      } catch (err) {

        if (closed) return;

        if (err.response?.status === 401) {
          setUser(null);
          return;
        }

        setError(
          err.response?.data?.message ||
          "Unable to update friends."
        );

      } finally {

        loadingNow = false;

        if (!closed && again) {

          again = false;
          load();

        } else if (!closed) {

          setLoading(false);

        }

      }

    }

    // ======================================
    // SCHEDULE REFRESH
    // ======================================

    function schedule() {

      clearTimeout(debounce);

      debounce = setTimeout(load, 150);

    }

    // ======================================
    // SOCKET CONNECTION
    // ======================================

    const origin = new URL(
      api.defaults.baseURL || "/api",
      window.location.href
    ).origin;

    const socket = io(origin, {

      path: "/api/socket.io",

      withCredentials: true,

      autoConnect: false,

      transports: ["websocket"]

    });

    socket.on("connect", () => {

      console.log("Socket connected");

      setLive(true);

      schedule();

    });

    socket.on("friends:changed", () => {

      schedule();

    });

    socket.on("disconnect", () => {

      setLive(false);

    });

    socket.on("connect_error", () => {

      setLive(false);

    });

    function sync() {

      if (!document.hidden) {

        if (!socket.active) {
          socket.connect();
        }

        schedule();

      }

    }

    reload.current = schedule;

    socket.connect();

    schedule();

    // Fallback when Socket.IO is unavailable

    const fallback = setInterval(() => {

      if (!socket.connected && !document.hidden) {
        sync();
      }

    }, 60000);

    document.addEventListener(
      "visibilitychange",
      sync
    );

    window.addEventListener("online", sync);

    // ======================================
    // CLEANUP
    // ======================================

    return () => {

      closed = true;

      reload.current = null;

      document.removeEventListener(
        "visibilitychange",
        sync
      );

      window.removeEventListener("online", sync);

      clearInterval(fallback);

      clearTimeout(debounce);

      clearTimeout(timer);

      controller.abort();

      socket.off();

      socket.disconnect();

    };

  }, [account, setUser]);

  return {
    groups,
    refresh,
    loading,
    error,
    notice,
    live
  };

}