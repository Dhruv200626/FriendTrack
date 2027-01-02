import { useEffect, useState } from "react";

const sections = [
  [
    "incoming",
    "Incoming requests",
    ["Accept", "Decline"],
  ],
  [
    "sent",
    "Sent requests",
    ["Cancel"],
  ],
  [
    "friends",
    "My friends",
    ["Remove"],
  ],
];

export default function Connections({ api }) {
  const [groups, setGroups] = useState(null);
  const [version, setVersion] = useState(0);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    api
      .get("/friends/connections")
      .then(({ data }) => {
        if (active) {
          setGroups(data);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err.response?.data?.message ||
              "Cannot load friends."
          );
        }
      })
      .finally(() => {
        if (active) {
          setBusy(false);
        }
      });

    return () => {
      active = false;
    };
  }, [api, version]);

  function refresh() {
    setError("");
    setBusy(true);
    setVersion((v) => v + 1);
  }

  async function act(person, label) {
    if (
      label === "Remove" &&
      !window.confirm(
        "Remove " + person.name + "?"
      )
    ) {
      return;
    }

    setBusy(true);
    setError("");

    try {
      await api.post(
        "/friends/connections/" +
          person.id +
          "/" +
          label.toLowerCase(),
        {}
      );

      setGroups(null);
      refresh();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Request failed. Refresh to check."
      );

      setBusy(false);
    }
  }

  return (
    <section
      className="connections"
      aria-busy={busy}
    >
      <button
        type="button"
        disabled={busy}
        onClick={refresh}
      >
        {busy ? "Updating…" : "Refresh"}
      </button>

      {error && (
        <p role="alert">{error}</p>
      )}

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
                    disabled={busy}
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