import { useState } from "react";

import api from "../services/api";

const sections = [
  [
    "incoming",
    "Incoming requests",
    ["Accept", "Decline"]
  ],
  [
    "sent",
    "Sent requests",
    ["Cancel"]
  ],
  [
    "friends",
    "My friends",
    ["Remove"]
  ]
];

export default function Connections({
  feed,
  setUser,
  onChange
}) {

  const {
    groups,
    error,
    refresh,
    loading,
    live
  } = feed;

  const [busy, setBusy] = useState(false);

  const [failure, setFailure] = useState("");

  // ======================================
  // MANAGE FRIEND REQUESTS
  // ======================================

  async function act(person, label) {

    if (busy) return;

    if (
      label === "Remove" &&
      !window.confirm(
        `Remove ${person.name}?`
      )
    ) {
      return;
    }

    setBusy(true);

    setFailure("");

    try {

      await api.post(
        `/friends/connections/${person.id}/${label.toLowerCase()}`,
        {}
      );

      onChange();

      refresh();

    } catch (err) {

      if (err.response?.status === 401) {
        setUser(null);
        return;
      }

      setFailure(
        err.response?.data?.message ||
          "Request failed."
      );

      refresh();

    } finally {

      setBusy(false);

    }

  }

  return (

    <section
      className="connections"
      aria-busy={busy || loading}
    >

      {/* LIVE CONNECTION STATUS */}

      <div className="ft-live-toolbar">

        <span
          className={
            live ? "ft-live" : "ft-waiting"
          }
        >
          {live
            ? "Live updates on"
            : "Live updates paused"}
        </span>

        <button
          type="button"
          disabled={busy || loading}
          onClick={() => {
            setFailure("");
            refresh();
          }}
        >
          {busy || loading
            ? "Updating..."
            : "Refresh"}
        </button>

      </div>

      {/* ERROR MESSAGE */}

      {(failure || error) && (
        <p role="alert">
          {failure || error}
        </p>
      )}

      {/* FRIEND LISTS */}

      {groups &&
        sections.map(([key, title, actions]) => (

          <section key={key}>

            <h3>
              {title} ({groups[key].length})
            </h3>

            {groups[key].length === 0 && (
              <p>None yet.</p>
            )}

            {groups[key].map((person) => (

              <div
                className="connection-row"
                key={person.id}
              >

                <div>

                  <strong>
                    {person.name}
                  </strong>

                  <small>
                    {person.friendId}
                  </small>

                </div>

                {actions.map((label) => (

                  <button
                    type="button"
                    key={label}
                    disabled={busy || loading}
                    onClick={() =>
                      act(person, label)
                    }
                  >
                    {label}
                  </button>

                ))}

              </div>

            ))}

          </section>

        ))}

    </section>

  );

}