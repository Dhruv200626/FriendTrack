# FriendTrack

FriendTrack is a web app for coordinating meetups. We’re building toward live location sharing where each person chooses who can see their position and for how long.

**Today, you can create an account, copy your Friend ID, and find yourself on a map.** Friends cannot see your location yet. The next step is to connect two accounts through a friend request.

[What we’ve built](#completed-work) · [What’s left](#remaining-work) · [Quick start](#quick-start) · [API](#api-reference) · [Troubleshooting](#troubleshooting)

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

## Remaining work

### Friends and requests — next priority

- [ ] Look up an exact Friend ID and return only the public name and ID.
- [ ] Store pending requests in MongoDB and prevent self-requests and duplicates.
- [ ] Let the sender cancel a request and the recipient accept or decline it.
- [ ] Show incoming requests, sent requests, and accepted friends in the **Friends** tab.
- [ ] Let either person remove a friend and revoke any active sharing permission.

**First end-to-end test:** Create two accounts in separate browsers. Send a request from one account and accept it from the other. Both accounts should list each other as friends, with location sharing still off.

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

## API reference

The local API runs at `http://localhost:5000`. Send POST requests with `Content-Type: application/json`. Keep cookies enabled between requests.

| Method | Path | Request body | Expected result |
| --- | --- | --- | --- |
| GET | `/` | None | `200` · Server status |
| POST | `/api/auth/register` | `name`, `email`, `password` | `201` · Create account and start session |
| POST | `/api/auth/login` | `email`, `password` | `200` · Start a new session |
| GET | `/api/auth/me` | None | `200` · Return the signed-in profile |
| POST | `/api/auth/logout` | `{}` | `200` · Invalidate the session and clear the cookie |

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

## Project structure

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
│   ├── controllers/   authController.js
│   ├── middleware/    authMiddleware.js
│   ├── models/        User.js
│   ├── routes/        authRoutes.js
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
| `415` on logout | Send an empty JSON object `{}` with the JSON content type. |
| Location permission denied | Allow location in the browser and operating system. Use localhost for development and HTTPS when deployed. |
| Blank map | Check that Leaflet CSS is imported, the map container has a nonzero height, and the browser can load map tiles. |

## Author and license

[Dhruv Gosavi](https://github.com/Dhruv200626) · B.Sc. Information Technology  
Released under the [MIT License](LICENSE).
