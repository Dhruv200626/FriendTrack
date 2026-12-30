# FriendTrack

FriendTrack is a web app for finding friends by ID and coordinating meetups. You can create an account, find your position on a map, and look up another user by their exact Friend ID.

**Location stays private from other users.** A friend request never grants access to your position. Live sharing is planned and will require a separate choice of recipient and duration.

[Progress](#completed-work) · [Roadmap](#remaining-work) · [Quick start](#quick-start) · [Test a friend request](#test-a-friend-request) · [API](#api-reference) · [Troubleshooting](#troubleshooting)

## Completed work

### Accounts and sessions

- [x] Connect the Express API to MongoDB through Mongoose.
- [x] Register users, validate input, and reject duplicate email addresses.
- [x] Hash passwords with bcrypt and limit repeated login and registration attempts.
- [x] Sign users in with a one-hour JWT stored in an HTTP-only cookie.
- [x] Restore valid sessions after refresh, protect the dashboard, and invalidate the session on logout.
- [x] Generate a unique Friend ID for each account and let users copy it from **Profile** or **Friends**.

### Dashboard and personal map

- [x] Build responsive navigation for **Live Map**, **Friends**, and **Profile**.
- [x] Display an interactive OpenStreetMap map with pan and zoom controls.
- [x] Request a single position when the user selects **My Location**.
- [x] Show a marker, estimated accuracy radius, and time of the reading.
- [x] Let users clear the marker and handle denied permissions or unavailable locations.
- [x] Set up Socket.IO to log connection and disconnection events.

### Friend search

- [x] Search for another account by exact Friend ID, such as `FT-ABC123DEF456`. The server trims spaces and converts letters to uppercase.
- [x] Return the public name, Friend ID, profile image, and relationship status. Keep email and location out of search results.
- [x] Reject attempts to look up your own Friend ID.

## Friend requests in progress

The **Friends** panel includes an **Add Friend** action. The request endpoint creates a pending record in MongoDB. Each pair of users has a single key, so sending a request in the opposite direction should still count as a duplicate.

Search has been checked with a second account and with the signed-in user's own ID. The [two-account test](#test-a-friend-request) still needs to confirm that a request persists after refresh, appears correctly to both users, and cannot be duplicated.

## Remaining work

### Friend requests and connections

- [ ] Verify the pending request flow end to end.
- [ ] Show incoming and sent requests without requiring another search.
- [ ] Let the recipient accept or decline a request and the sender cancel it.
- [ ] List accepted friends and notify users when a request changes.
- [ ] Let either person remove a friend and revoke any active sharing permission.

### Live location sharing

- [ ] Let a user choose specific friends and a sharing duration.
- [ ] Show who can see the location and provide a visible **Stop sharing** control.
- [ ] Authenticate Socket.IO connections and check permissions on the server before delivering each update.
- [ ] Show authorized friends on the map with a timestamp for each position.
- [ ] Stop updates on expiry, logout, or revocation. Clear stale markers when a connection drops.

### Testing and deployment

- [ ] Add automated tests for registration, session expiry, friend requests, and sharing permissions.
- [ ] Test with two devices, including permission denial, lost connections, and reconnection.
- [ ] Deploy the frontend and backend over HTTPS, configure production cookies and allowed origins, and restrict database access to the backend.
- [ ] Verify the complete meetup flow on mobile and desktop before release.

## How location works today

**My Location** takes one reading per click. To update your position, select it again. The eye-off button removes the marker and accuracy circle. The map may stay centered on the same area.

The dashboard keeps the reading in React state and clears it on reload. It does not send the coordinates to the FriendTrack API, MongoDB, or other users. The browser requests map tiles from [OpenStreetMap](https://www.openstreetmap.org/copyright), so the tile provider can infer the area being viewed.

## Technology stack

| Area | Tools |
| --- | --- |
| Interface | React, Vite, React Router, CSS, Lucide React |
| Maps and location | Leaflet, React Leaflet, OpenStreetMap, browser Geolocation API |
| API and storage | Node.js, Express, Axios, MongoDB Atlas, Mongoose |
| Authentication | bcryptjs, jsonwebtoken, cookie-parser, express-rate-limit |
| Real-time connections | Socket.IO, currently used for connection events only |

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

If you already have the project, open the folder containing both `client/` and `server/`. Skip cloning and keep your working database connection.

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

**Using MongoDB Atlas?** Follow the [Atlas connection guide](https://www.mongodb.com/docs/atlas/driver-connection/) and replace only the `MONGO_URI` line.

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

## Try the dashboard

1. Choose **Create Account**. Enter a name, an unused email, and a test password with at least 12 characters and no more than 72 UTF-8 bytes.
2. Open **Profile**, copy your Friend ID, and refresh the page. Your session and Friend ID should remain available.
3. Open **Live Map** and select **My Location**. If you allow access, check the marker, accuracy, and timestamp. If you deny access, the dashboard should explain how to enable permission.
4. Remove the marker with the eye-off button. Open **Friends** and confirm the same Friend ID appears.
5. Sign out and visit [the dashboard](http://localhost:5173/dashboard) directly. The app should return you to the sign-in screen.
6. Sign in again. Your Friend ID should match the one you copied in step 2.

## Test a friend request

Use two separate browser profiles or different browsers so the accounts have independent cookies. You can run the whole test in the dashboard without Postman.

1. Sign in to account A in one browser and account B in the other. Copy each account’s ID from **Friends**.
2. In account A, search for A’s own ID. Expect **This is your own Friend ID**.
3. Search for B’s ID. Check the name before continuing. If the accounts have no existing relationship, select **Add Friend** once.
4. Refresh A’s dashboard and search for B again. Expect **Request Sent**.
5. In account B, search for A. Expect **Request Received**. Neither side should see a second **Add Friend** button for the same pair.

The test ends with a pending request. Accepting and declining requests are still on the roadmap. Search again to refresh the status.

## API reference

The local API runs at `http://localhost:5000`. Send JSON bodies with `Content-Type: application/json` and keep cookies enabled between requests. The profile, logout, and friend routes require a signed-in session.

| Method | Path | Request body | Expected result |
| --- | --- | --- | --- |
| GET | `/` | None | `200` · Server status |
| POST | `/api/auth/register` | `name`, `email`, `password` | `201` · Create account and start session |
| POST | `/api/auth/login` | `email`, `password` | `200` · Start a new session |
| GET | `/api/auth/me` | None | `200` · Return the signed-in profile |
| POST | `/api/auth/logout` | `{}` | `200` · Invalidate the session and clear the cookie |
| GET | `/api/friends/search/:friendId` | None | `200` · Public profile and relationship |
| POST | `/api/friends/request` | `friendId` | `201` · Pending request with ID and creation time |

### Friend search and request

Replace the example ID with the other account’s Friend ID. It must start with `FT-` followed by 12 hexadecimal characters.

**Example response for `GET /api/friends/search/FT-ABC123DEF456`**

```json
{
  "success": true,
  "user": {
    "name": "Demo Friend",
    "friendId": "FT-ABC123DEF456",
    "profileImage": ""
  },
  "relationship": "none"
}
```

| Relationship | What the signed-in user sees |
| --- | --- |
| `none` | **Add Friend** |
| `request_sent` | **Request Sent** |
| `request_received` | **Request Received** |
| `friends` | **Friends** for an accepted relationship. The acceptance flow is planned. |

**Example body for `POST /api/friends/request`**

```json
{
  "friendId": "FT-ABC123DEF456"
}
```

The server identifies the sender from the session cookie. The client supplies only the recipient’s Friend ID.

| Status | What to check |
| --- | --- |
| `400` | Check the ID format and make sure you used a different account’s ID. |
| `401` | Sign in again and check that the browser sends the session cookie. |
| `404` | Copy the ID directly from the other account. |
| `409` | A request already exists in either direction, or the two users are already friends. Search again to see the current status. |
| `429` | Search and request creation share a limit of 30 requests per account per minute. Wait before retrying. |

<details>
<summary>Example profile response and session behavior</summary>

### Example profile response

```json
{
  "success": true,
  "message": "Profile fetched successfully",
  "user": {
    "id": "674abc123456789012345678",
    "name": "Demo User",
    "email": "demo@example.com",
    "friendId": "FT-A72F91BC438D",
    "profileImage": "",
    "createdAt": "2026-12-30T10:00:00.000Z"
  }
}
```

### Session behavior

- The server hashes passwords with bcrypt and stores the hash in MongoDB.
- Registration and login set a one-hour JWT in the HTTP-only `token` cookie. Axios includes it with requests through `withCredentials: true`.
- The authentication middleware verifies the token and checks the session ID against MongoDB. Signing in on another device replaces the previous session.
- The client checks the session at startup and every minute. A `401` from `/api/auth/me` is expected when signed out.
- Registration and login share a limit of 20 requests per IP address in 15 minutes.

</details>

<details>
<summary>Project structure</summary>

```text
FriendTrack/
├── client/src/
│   ├── components/    LiveMap.jsx, Sidebar.jsx
│   ├── pages/         Auth.jsx, Dashboard.jsx
│   ├── services/      api.js
│   ├── styles/        Auth.css, Dashboard.css
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── server/
│   ├── config/        db.js
│   ├── controllers/   authController.js, friendController.js
│   ├── middleware/    authMiddleware.js
│   ├── models/        User.js, Friendship.js
│   ├── routes/        authRoutes.js, friendRoutes.js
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
| `415` on logout | Send an empty JSON object `{}` with the JSON content type. |
| Location permission denied | Allow location in the browser and operating system. Use localhost for development and HTTPS when deployed. |
| Blank map | Check that Leaflet CSS is imported, the map container has a nonzero height, and the browser can load map tiles. |

## Author and license

[Dhruv Gosavi](https://github.com/Dhruv200626) · B.Sc. Information Technology  
Released under the [MIT License](LICENSE).
