# 📍 FriendTrack – Real-Time Friend Location Sharing

FriendTrack is a real-time location-sharing web application that allows users to share their live location with friends and view their friends' locations on an interactive map.

The application focuses on helping friends stay connected through secure, permission-based location sharing and real-time updates.

## 🚀 Features

- User Registration and Login
- Secure Authentication using JWT
- Password Hashing
- Unique Friend ID Generation
- Send and Accept Friend Requests
- Real-Time Location Sharing
- Interactive Map Integration
- Live Location Updates using Socket.IO
- Start and Stop Location Sharing
- Privacy and Location Access Controls

## 🛠️ Technology Stack

### Frontend
- React.js
- Vite
- CSS
- Axios
- React Router
- Leaflet
- OpenStreetMap

### Backend
- Node.js
- Express.js
- Socket.IO
- MongoDB
- Mongoose
- JWT Authentication
- bcryptjs

### Location Services
- Browser Geolocation API
- OpenStreetMap

## 📂 Project Structure

```text
FriendTrack/
│
├── client/
│   ├── public/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.jsx
│   └── package.json
│
├── server/
│   ├── config/
│   ├── controllers/
│   ├── models/
│   ├── routes/
│   ├── server.js
│   ├── .env
│   └── package.json
│
├── .gitignore
└── README.md
```

## ⚙️ Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/FriendTrack.git
cd FriendTrack
```

### 2. Setup Frontend

```bash
cd client
npm install
```

### 3. Setup Backend

Open another terminal:

```bash
cd server
npm install
```

### 4. Configure Environment Variables

Create a `.env` file inside the server folder.

```env
PORT=5000
CLIENT_URL=http://localhost:5173
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_secret_key
```

### 5. Run Backend

```bash
cd server
npm run dev
```

### 6. Run Frontend

```bash
cd client
npm run dev
```

Open your browser:

http://localhost:5173

## 🔄 How It Works

1. Users register and log in to FriendTrack.
2. Each user receives a unique Friend ID.
3. Users connect with friends through friend requests.
4. Friends accept location-sharing permissions.
5. The browser obtains location coordinates after user permission.
6. The backend validates and processes location updates.
7. Socket.IO distributes authorized real-time updates.
8. Friends can view shared locations on an interactive map.

## 🔐 Security and Privacy

- Location sharing requires user consent.
- Only authorized friends can view shared locations.
- Users can stop sharing whenever they want.
- Passwords are securely hashed.
- JWT protects authenticated API routes.
- Sensitive credentials are stored in environment variables.

## 🗺️ Development Roadmap

- [x] React + Vite project setup
- [x] Node.js + Express initial backend
- [ ] MongoDB Atlas integration
- [ ] User Registration and Login
- [ ] JWT Authentication
- [ ] Unique Friend ID System
- [ ] Friend Request Management
- [ ] GPS Location Access
- [ ] Interactive Map Integration
- [ ] Real-Time Location Tracking
- [ ] Privacy and Sharing Controls
- [ ] Testing and Deployment

## 🎯 Project Objective

The objective of FriendTrack is to develop a secure and user-friendly location-sharing platform using modern web technologies, allowing friends to stay connected through real-time location updates.

## 👨‍💻 Developer

**Dhruv Gosavi**

B.Sc. Information Technology

## 📄 License

This project is developed for educational and learning purposes.