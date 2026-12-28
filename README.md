# FriendTrack

FriendTrack is a web app in development for friends who want to find each other during a meetup. The goal is to let each person choose who can see their location, share it on a map, and stop sharing at any time.

**Current milestone · MongoDB integration**  
The Express server connects to MongoDB before it accepts requests. You can check the API in a browser and see Socket.IO connections in the server logs. The React client still shows the Vite starter screen. Accounts, maps, and live location sharing are planned.

[Local setup](#local-setup) · [Verify the API](#verify-the-api) · [Troubleshooting](#troubleshooting) · [Roadmap](#roadmap)

## Local setup

Use Git, Node.js 24 with npm, and a MongoDB Atlas cluster or a local MongoDB instance.

### 1. Clone and install

```sh
git clone https://github.com/Dhruv200626/FriendTrack.git
cd FriendTrack
npm --prefix server ci
npm --prefix client ci
```

The client and server each have a package manifest and a lockfile. Run the commands below from the repository root, the folder containing both `client/` and `server/`.

### 2. Configure MongoDB

Create `server/.env` with one variable per line. This example assumes MongoDB is running locally on port 27017.

```dotenv
PORT=5000
CLIENT_URL=http://localhost:5173
MONGO_URI=mongodb://127.0.0.1:27017/friendtrack
```

**Using MongoDB Atlas?** Follow the [Atlas connection guide](https://www.mongodb.com/docs/atlas/driver-connection/) and replace only the `MONGO_URI` line.

1. Create a database user with `readWrite` access to the `friendtrack` database. Use a unique, strong password.
2. Add the IP address of the machine running the backend to the project's IP access list. For local development, choose **Add Your Current IP Address** from that machine.
3. Open **Connect → Drivers → Node.js** and copy the connection string. Set the database name to `friendtrack` before the question mark.

```dotenv
MONGO_URI=mongodb+srv://<db-user>:<encoded-password>@<cluster-host>/friendtrack?retryWrites=true&w=majority
```

Replace all three placeholders, including the angle brackets. Percent-encode reserved characters in the username or password. For example, `@` inside a password becomes `%40`.

> Keep `server/.env` out of Git. Never place database credentials in the React client, commit them to GitHub, or include them in screenshots.

### 3. Start the backend and frontend

In the first terminal, start Express with Nodemon.

```sh
npm --prefix server run dev
```

Wait for both startup messages before testing the API.

```text
MongoDB Connected: <database-host>
FriendTrack running on port 5000
```

Open a second terminal in the repository root and start Vite.

```sh
npm --prefix client run dev
```

Open [localhost:5173](http://localhost:5173). If Vite selects a different port, update `CLIENT_URL` in `server/.env` to match the browser origin and restart the backend.

## Verify the API

Open [GET /](http://localhost:5000/) in a browser. With the default port, the server returns this JSON.

```json
{
  "message": "Welcome to FriendTrack API",
  "status": "Server Running"
}
```

This response confirms the HTTP server is reachable. The server waits for an initial MongoDB connection at startup. The route itself does not query the database on each request.

## Project structure

| Path | Responsibility |
| --- | --- |
| [client/src/App.jsx](client/src/App.jsx) | React entry screen served by Vite |
| [client/package.json](client/package.json) | Frontend dependencies and scripts for development, linting, and builds |
| [server/server.js](server/server.js) | Express routes, CORS, HTTP startup, and Socket.IO connection events |
| [server/config/db.js](server/config/db.js) | Mongoose connection and startup error handling |
| [server/package.json](server/package.json) | Backend dependencies and scripts for Node.js and Nodemon |

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| `ENOENT` or `Missing script: "dev"` | Run the commands above from the repository root. Each npm command needs the correct `--prefix`. |
| `Cannot find module './config/db'` | Check that `server/config/db.js` exists and matches the import in `server/server.js`. |
| `Invalid scheme` | Use one `MONGO_URI=` assignment. The value must start with `mongodb://` or `mongodb+srv://`. |
| `bad auth` | Verify the Atlas database user's credentials and the encoding of special characters. Your Atlas website login is separate. |
| Server selection timeout | Check that the cluster is running, your current public IP is allowed, and the network permits outbound database traffic. |
| The UI opens but the API is unreachable | Check the backend terminal first. A failed MongoDB connection stops the server before it opens the HTTP port. |

## Roadmap

- [x] Set up the React client and Express server.
- [x] Connect MongoDB through Mongoose and expose a status route.
- [x] Log Socket.IO connection and disconnection events.
- [ ] Add registration, password hashing, login, and authenticated sessions.
- [ ] Introduce unique friend IDs and friend requests.
- [ ] Add separate sharing permissions for each friend. Accepting a friend request should never start location sharing.
- [ ] Request browser location only when a user starts sharing. Show active sharing and a visible stop control.
- [ ] Verify recipient permissions on the server before sending each update. Stop delivery when permission is revoked.
- [ ] Display approved friends on a Leaflet map with OpenStreetMap data.
- [ ] Test permission denial, revocation, stale locations, and reconnection before deployment.

## Author and license

[Dhruv Gosavi](https://github.com/Dhruv200626) · B.Sc. Information Technology  
Released under the [MIT License](LICENSE).
