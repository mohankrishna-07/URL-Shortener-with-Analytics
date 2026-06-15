# Shortify - Full-Stack URL Shortener with Real-Time Analytics

Shortify is a modern, full-stack URL Shortener application built with React, Node.js (Express), and MongoDB (Mongoose). It allows authenticated users to create short links for long URLs, assign custom aliases, set expiration dates, perform bulk URL shortening via CSV, and view detailed real-time performance insights (daily click trends, devices, browsers, operating systems, and visitor logs).

---

## 🛠️ Tech Stack & Architecture

### Tech Stack
- **Frontend**: React (Vite), Lucide Icons, Recharts (Data Visualizations), Vanilla CSS (Design System)
- **Backend**: Node.js, Express, Mongoose, JSON Web Tokens (JWT), BcryptJS (Password Hashing), Express Useragent & Request IP (Analytics)
- **Database**: MongoDB (with local `mongodb-memory-server` fallback for zero-configuration testing)

### Architecture Diagram

```mermaid
graph TD
    subgraph Client [React Frontend (Port 5173)]
        UI[User Dashboard & Analytics]
        API_C[API Fetch Client]
        QR[QR Code Utility]
        CSV[CSV Parser]
    end
    
    subgraph Server [Express Backend (Port 5000)]
        Redirect[Redirection Handler /r/:code]
        AuthRoute[Auth Routes /api/auth/*]
        URLRoute[URL Routes /api/url/*]
        AnalyticsRoute[Analytics Routes /api/analytics/*]
        
        Middleware[Auth Middleware]
    end

    subgraph Database [MongoDB Database]
        Schema_User[User Schema]
        Schema_Url[URL Schema]
        Schema_Visit[Visit Schema]
    end

    UI --> API_C
    API_C -->|HTTP REST Requests| Server
    UI -->|Click short URL| Redirect
    Redirect -->|Updates Clicks & Logs Visit| Database
    AuthRoute -->|Sign Up / Login| Database
    URLRoute -->|Protected CRUD / Bulk| Database
    AnalyticsRoute -->|Aggregate Stats| Database
    URLRoute -.-> Middleware
    AnalyticsRoute -.-> Middleware
```

---

## 🚀 Getting Started

Follow these steps to run the application locally on your machine.

### Prerequisites
- [Node.js](https://nodejs.org/) (v18 or higher recommended)
- `npm` (packaged with Node.js)

### Installation

1. **Clone or Open the Repository**:
   Navigate to the project directory:
   ```bash
   cd "c:/Users/Mohan Krishna/Desktop/katomaran project"
   ```

2. **Install All Dependencies**:
   A root utility script is provided to install dependencies across the root workspace, frontend, and backend packages:
   ```bash
   npm run install-all
   ```

3. **Configure Environment Variables**:
   A default environment configuration is ready in `backend/.env`. If you wish to use your own MongoDB instance or change secrets, copy `backend/.env.example` to `backend/.env` and update:
   ```env
   PORT=5000
   MONGODB_URI=mongodb://localhost:27017/url-shortener
   JWT_SECRET=supersecretjwtkey12345!
   BASE_URL=http://localhost:5000
   ```
   *Note: If `MONGODB_URI` is left blank, the application will **automatically spin up an in-memory MongoDB database server** so it runs out-of-the-box without manual database setup.*

### Running the Application

To run both the backend API server and the React frontend development server concurrently:

```bash
npm run dev
```

- **Frontend Dashboard**: Open [http://localhost:5173](http://localhost:5173) in your browser.
- **Backend API Server**: Runs on [http://localhost:5000](http://localhost:5000).
- **Short URL Redirections**: Short URLs follow the structure `http://localhost:5000/r/:code`.

---

## 💡 Key Features & Code Tour

- **Secure JWT Auth**: Sign up, log in, and manage private URLs. Tokens are cached in `localStorage` and sent in headers.
- **Auto-HTTP Prefixer**: Inputs like `google.com` are automatically normalized to `http://google.com` to ensure correct redirections.
- **Custom Alias Validation**: Ensures custom codes are unique, alphanumeric, and formatted properly.
- **Interactive Graphs**: Single URL page shows daily click line charts and device/browser pie charts.
- **Mock Location Geolocation**: In local development, the system detects local subnet/localhost IPs (`127.0.0.1` or `::1`) and assigns a randomized country location to populate the geographic chart.
- **Bulk CSV Upload**: Supports custom CSV syntax like:
  ```csv
  originalUrl,title,customAlias
  https://google.com,Google Search,google-search
  https://github.com,GitHub Portal,github-dev
  ```

---

## 📋 Assumptions Made

1. **Database Availability**: Assumed that the test machine might not have MongoDB or PostgreSQL active. Integrated `mongodb-memory-server` as a plug-and-play fallback.
2. **Redirection Routing**: Server-side redirection occurs via `/r/:code` to avoid namespace collisions with Express api routers (`/api/*`).
3. **Data Persistency on Fallback**: If using the in-memory fallback, database collections will refresh when the server process is restarted. Specify a custom `MONGODB_URI` in `backend/.env` to persist.

---

## 🎥 Explanatory Video Demonstration
*Please find below the Loom/YouTube video link explaining and demonstrating the application:*

> [!IMPORTANT]
> **Video Link**: [PASTE YOUR LOOM OR YOUTUBE LINK HERE]
> *(Per evaluation instructions, submissions without an explanatory video showing a walkthrough of code and features will not be reviewed.)*

---

This project is a part of a hackathon run by https://katomaran.com
