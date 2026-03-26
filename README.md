# StudyShare

Full-stack student notes sharing platform (Phase 1) per `spec_v2.md`.

- **Frontend:** React (Vite), Tailwind CSS, Axios  
- **Backend:** Node.js, Express.js, JWT, Multer (PDF only)  
- **Database:** MongoDB (local)

## Prerequisites

- Node.js 18+
- MongoDB running locally (e.g. `mongodb://127.0.0.1:27017`)

## Setup

### 1. MongoDB

Start the MongoDB service so connections to `mongodb://127.0.0.1:27017` succeed.

### 2. Backend

```bash
cd server
copy .env.example .env
npm install
```

Edit `server/.env` and set `JWT_SECRET` to a long random string.

### 3. Frontend

```bash
cd client
copy .env.example .env
npm install
```

Adjust `VITE_API_URL` if the API is not at `http://localhost:5000/api`.

## Run locally

**Terminal 1 — API**

```bash
cd server
npm run dev
```

**Terminal 2 — Web app**

```bash
cd client
npm run dev
```

- App: http://localhost:5173  
- API: http://localhost:5000 (health: `GET http://localhost:5000/api/health`)

Register as **Contributor** to upload PDFs; **Student** can browse, download, like, and comment.

## Project layout

- `server/` — Express MVC (`controllers`, `models`, `routes`, `middlewares`, `uploads/notes/`)
- `client/` — React SPA (`src/pages`, `src/api`, `src/context`)

PDFs are stored under `server/uploads/notes/` with names `timestamp_originalfilename`.
