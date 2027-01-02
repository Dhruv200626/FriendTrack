# FriendTrack

FriendTrack helps friends coordinate meetups. Find someone by their **Friend ID**, send a request, and see their response without refreshing the page. The map lets you check your own position.

**What’s live today?** Friend requests and notifications update in real time. Your friends cannot see your location. Accepting a request gives no access to GPS coordinates.

[Features](#features) · [Roadmap](#roadmap) · [Quick start](#quick-start) · [Test with two accounts](#test-with-two-accounts) · [API](#api-reference) · [Troubleshooting](#troubleshooting)

## Features

| Area | What works today |
| --- | --- |
| Accounts | Register, sign in, restore a session after refresh, and sign out. Passwords are hashed with bcrypt. |
| Profile | View your details and copy your unique Friend ID. |
| Find friends | Search by exact ID, check the public profile, and see your relationship status. The server rejects self-requests and duplicates. |
| Manage connections | Review incoming and sent requests. Recipients can accept or decline, senders can cancel, and either friend can remove the connection. |
| Real-time notifications | Get in-app banners for new requests and acceptances. The bell shows the number of pending incoming requests. Select it to open **Friends**. |
| Personal map | Pan and zoom, request a location reading, view its accuracy and timestamp, and clear the marker. |
| Responsive dashboard | Switch between **Live Map**, **Friends**, and **Profile** on desktop or mobile. |

### Location privacy

**My Location** requests one reading from your browser. Select it again to update the marker. The dashboard holds the coordinates in React state and clears them on reload. The eye-off button removes the marker and accuracy circle, though the map can remain centered on the same area.

The app does not send those coordinates to the FriendTrack API, MongoDB, or other users. The browser loads map tiles from [OpenStreetMap](https://www.openstreetmap.org/copyright), so the tile provider can infer which area you are viewing.

## Roadmap

### Next up — online status

- [ ] Show online, offline, and last-seen information to accepted friends, with visibility controls.
- [ ] Keep a user online until their last active tab disconnects and handle brief network interruptions.

### Optional live location sharing

- [ ] Let each person choose which friends can see their position and for how long.
- [ ] Show active recipients and provide a visible **Stop sharing** control.
- [ ] Check permission on the server before every update. End access on expiry, logout, removal, or revocation.
- [ ] Display authorized friends on the map with timestamps, stale-location warnings, and distance estimates.

### Testing and deployment

- [ ] Add repeatable tests for session expiry, request permissions, reconnection, and location consent.
- [ ] Test on separate mobile devices under intermittent connectivity.
- [ ] Deploy over HTTPS with secure cookies, restricted database access, and WebSocket support.

## Technology stack

| Layer | Tools |
| --- | --- |
| Frontend | React, Vite, React Router, Axios, Lucide React, CSS |
| Maps | Leaflet, React Leaflet, OpenStreetMap, browser Geolocation API |
| Backend | Node.js, Express, Socket.IO |
| Database | MongoDB Atlas or local MongoDB, Mongoose |
| Authentication | bcryptjs, jsonwebtoken, cookie-parser, express-rate-limit |

## Quick start

Use Git, Node.js 24 with npm, and either MongoDB Atlas or a local MongoDB server. An internet connection is needed for map tiles.

### 1. Install dependencies

For a fresh checkout, run the following commands.

```sh
git clone https://github.com/Dhruv200626/FriendTrack.git
cd FriendTrack
npm --prefix server ci
npm --prefix client ci
```

For an existing checkout, skip the clone and run the two npm commands from the directory containing `client/` and `server/`. If a folder has no lockfile, use `npm install` in that folder instead of `npm ci`.

### 2. Configure the backend

Create or update `server/.env`. The example below uses a local MongoDB instance. If you already have a working `MONGO_URI`, leave it in place.

```dotenv
PORT=5000
CLIENT_URL=http://localhost:5173
MONGO_URI=mongodb://127.0.0.1:27017/friendtrack
JWT_SECRET=<replace-with-a-random-secret>
```

Generate a private signing secret once with Node.js. Paste the output into `JWT_SECRET` in place of the placeholder. Changing this value invalidates existing JWTs.

```sh
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
```

**MongoDB Atlas setup**

 Follow the [Atlas connection guide](https://www.mongodb.com/docs/atlas/driver-connection/) and replace only the `MONGO_URI` line.

1. Create a database user with `readWrite` access to the `friendtrack` database. Use a unique, strong password.
2. Add the IP address of the machine running the backend to the project's IP access list. For local development, choose **Add Your Current IP Address** from that machine.
3. Open **Connect → Drivers → Node.js** and copy the connection string. Set the database name to `friendtrack` before the question mark.

```dotenv
MONGO_URI=mongodb+srv://<db-user>:<encoded-password>@<cluster-host>/friendtrack?retryWrites=true&w=majority
```

Replace all three placeholders, including the angle brackets. Percent-encode reserved characters in the username or password. For example, `@` inside a password becomes `%40`.

> Keep `server/.env` out of Git. Use a separate password for the database user and rotate any credentials that have been shared. Never put the database URI or JWT secret in the React client.

### 3. Run both services

Open two terminals in the project root.

**Terminal 1 · Express API**

```sh
npm --prefix server run dev
```

Wait for the MongoDB connection message, then open [http://localhost:5000/](http://localhost:5000/). The API starts listening only after the initial database connection succeeds.

**Terminal 2 · React client**

```sh
npm --prefix client run dev -- --port 5173 --strictPort
```

Open [http://localhost:5173](http://localhost:5173). Use `localhost` consistently for the browser and API. If you change the frontend port, update `CLIENT_URL` and restart Express. If you change the API port, also update `baseURL` in `client/src/services/api.js`.

### 4. Verify live updates

Sign in and open **Friends**. Look for **Live updates on** beside **Refresh**. The client uses the origin from the Axios API URL and connects over WebSocket at `/api/socket.io`. Both services use the same HTTP-only session cookie. No separate notification server is required.

If you are upgrading an older checkout that lacks the Socket.IO packages, run these commands from the project root and restart both services.

```sh
npm --prefix client install socket.io-client@4
npm --prefix server install socket.io@4
```

## Test with two accounts

Use two browser profiles or a regular window and an incognito window. Sign in with a different test account in each. You can run the full check in the dashboard without Postman.

| Step | Action | Expected result |
| --- | --- | --- |
| 1 | In account B, copy the ID from **Profile** and switch to **Live Map**. | B can receive a notification while viewing the map. |
| 2 | In account A, open **Friends**, search for B’s ID, and select **Add Friend**. | B appears under **Sent requests**. B sees a banner and the bell count increases. |
| 3 | In B, select the bell and choose **Accept**. | A receives an acceptance notice. Both accounts list each other under **My friends**. |
| 4 | In A, select **My Location** and grant permission. | Only A sees the new marker. Sharing stays off for both accounts. |
| 5 | Remove the test friendship. Send another request and try **Cancel** or **Decline**. | Both lists update automatically. A second request for the same pending pair is rejected. |

To check reconnection, disconnect one browser from the network, change a request in the other, and reconnect. The returning browser should fetch the current list. The bell counts pending requests, so opening it alone does not clear the count.

## How notifications work

```mermaid
sequenceDiagram
    participant A as Sender
    participant S as FriendTrack server
    participant DB as MongoDB
    participant B as Recipient
    A->>S: Send a friend request
    S->>DB: Save the pending request
    DB-->>S: Confirm the write
    S-->>A: friends:changed
    S-->>B: friends:changed
    B->>S: Fetch connections with the session cookie
    S-->>B: Return the updated lists
    B->>B: Update the bell and show the banner
```

- **Authentication.** The server verifies the JWT and the active MongoDB session before joining a private account room. It rechecks the session periodically and before sending updates.
- **Delivery.** After a successful create, accept, decline, cancel, or removal, the server sends `friends:changed` to the two accounts involved. The event contains no profile or location data.
- **Refresh.** Each connected dashboard fetches its own lists from `GET /api/friends/connections`. A new incoming request or acceptance triggers a short banner. The lists also update after reconnection.
- **Fallback.** When the socket is disconnected, the visible dashboard retries every minute. **Refresh** remains available. Notifications appear inside the open app. Background push notifications are not implemented.

## API reference

The default API origin is `http://localhost:5000`. Send POST bodies with `Content-Type: application/json`. The profile, logout, and friend routes require a signed-in session. The Axios client must use `withCredentials: true`.

| Method | Path | Body | Result |
| --- | --- | --- | --- |
| GET | `/` | — | Server status |
| POST | `/api/auth/register` | `name`, `email`, `password` | Create an account and start a session |
| POST | `/api/auth/login` | `email`, `password` | Start a session |
| GET | `/api/auth/me` | — | Signed-in profile |
| POST | `/api/auth/logout` | `{}` | Invalidate the session and clear the cookie |
| GET | `/api/friends/search/:friendId` | — | Public profile and relationship |
| POST | `/api/friends/request` | `friendId` | Create a pending request |
| GET | `/api/friends/connections` | — | `incoming`, `sent`, and `friends` lists |
| POST | `/api/friends/connections/:id/accept` | `{}` | Recipient accepts a pending request |
| POST | `/api/friends/connections/:id/decline` | `{}` | Recipient declines a pending request |
| POST | `/api/friends/connections/:id/cancel` | `{}` | Sender cancels a pending request |
| POST | `/api/friends/connections/:id/remove` | `{}` | Either participant removes an accepted friendship |

**Use the right ID.** Search and request creation use the public `friendId`, such as `FT-ABC123DEF456`. The four connection actions use the MongoDB relationship `id` returned in a list entry.

<details>
<summary>Example request, response and status codes</summary>

For `POST /api/friends/request`, replace the example value with the recipient’s Friend ID. The server identifies the sender from the session.

```json
{
  "friendId": "FT-ABC123DEF456"
}
```

After sending, the sender’s `GET /api/friends/connections` response might look like this.

```json
{
  "incoming": [],
  "sent": [
    {
      "id": "674abc123456789012345678",
      "name": "Demo Friend",
      "friendId": "FT-ABC123DEF456"
    }
  ],
  "friends": []
}
```

The sender can cancel that request with `POST /api/friends/connections/674abc123456789012345678/cancel` and an empty JSON object `{}`.

| Search relationship | Dashboard label |
| --- | --- |
| `none` | Add Friend |
| `request_sent` | Request Sent |
| `request_received` | Request Received |
| `friends` | Friends |

| HTTP status | What to check |
| --- | --- |
| `400` | The Friend ID must contain `FT-` followed by 12 hexadecimal characters. Use another account’s ID. Check the relationship ID and action for connection requests. |
| `401` | Sign in again and check that the session cookie is sent. |
| `404` | The user was not found, or the action is no longer available to this account. Refresh the list. |
| `409` | The two users are already friends or have a pending request in either direction. |
| `415` | Send JSON with the correct content type, including `{}` for actions without fields. |
| `429` | Wait before retrying a rate-limited request. |

</details>

<details>
<summary>Account and session details</summary>

- Registration requires a name, an unused email address, and a password of at least 12 characters and at most 72 UTF-8 bytes.
- Registration and login set a one-hour JWT in the HTTP-only `token` cookie. The server checks the session ID against MongoDB. Signing in again on another device replaces the previous session.
- The client checks the session at startup and every minute. A `401` response from `/api/auth/me` is expected when signed out.
- Friend search returns the public name, Friend ID, profile image, and relationship. It excludes email and coordinates.

</details>

<details>
<summary>Project structure</summary>

```text
FriendTrack/
├── client/src/
│   ├── components/    LiveMap.jsx, Sidebar.jsx, Connections.jsx
│   ├── hooks/         useFriendUpdates.js
│   ├── pages/         Auth.jsx, Dashboard.jsx
│   ├── services/      api.js
│   ├── styles/        Auth.css, Dashboard.css, FriendUpdates.css
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── server/
│   ├── config/        db.js
│   ├── controllers/   authController.js, friendController.js
│   ├── middleware/    authMiddleware.js
│   ├── models/        User.js, Friendship.js
│   ├── routes/        authRoutes.js, friendRoutes.js, connections.js
│   ├── friendUpdates.js
│   └── server.js
├── .gitignore
├── LICENSE
└── README.md
```

</details>

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| `ENOENT` or `Missing script: "dev"` | Run the commands from the folder containing both `client/` and `server/`. Keep the appropriate `--prefix`. |
| `Invalid scheme` | Use one `MONGO_URI=` assignment. Its value must start with `mongodb://` or `mongodb+srv://`. |
| `bad auth` | Check the Atlas database username, password, and percent-encoding. Your Atlas website login is separate. |
| Server selection timeout | Confirm that the cluster is running and the backend machine's current public IP is on the Atlas access list. |
| Login succeeds but the dashboard redirects | Check the browser origin, `CLIENT_URL`, Axios credentials, and the `token` cookie. Avoid mixing `localhost` and `127.0.0.1` in browser URLs. |
| Both windows show the same account | Use different browser profiles. Two regular tabs share the same cookie. |
| **Live updates paused** | Check that the browser origin matches `CLIENT_URL`. Inspect the WebSocket connection to `/api/socket.io` and confirm the session cookie covers that path. |
| Requests update only after a refresh | Check that both services are running and both use the same Socket.IO path. If deployed behind a proxy, forward WebSocket upgrades. |
| Connection action fails | Use the relationship `id` from the current list. Only the sender can cancel and only the recipient can accept or decline. |
| Location permission denied | Allow location in the browser and operating system. Use localhost for development and HTTPS when deployed. |
| Blank map | Check that Leaflet CSS is imported, the map container has a nonzero height, and the browser can load map tiles. |

### Deployment note

The current Socket.IO implementation uses rooms in a single Node.js process. Running multiple instances requires routing events across processes. Use HTTPS and secure production cookies before making the service public.

## Author and license

[Dhruv Gosavi](https://github.com/Dhruv200626) · B.Sc. Information Technology  
Released under the [MIT License](LICENSE).
