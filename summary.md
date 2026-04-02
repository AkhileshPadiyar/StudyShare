# StudyShare — Project Summary (Evaluator & AI Reference)

This document describes the **StudyShare** full-stack application end-to-end: purpose, stack, architecture, data model, APIs, security, frontend behavior, configuration, and how to run it. It is written so you can **paste it into an AI model** or hand it to an **evaluator** and answer questions **without opening the codebase**.

---

## 1. What the project is

- **Name:** StudyShare  
- **Purpose:** A centralized **student notes sharing** web app for a single institution (per spec assumptions).  
- **Phase 1 scope:** Authentication, **role-based access**, **PDF upload/download**, **search & filter**, **likes** and **comments**, **download history** (`User.downloadedNotes`), **personalized browse** (branch/semester for logged-in users, with fallback), **My uploads** / **My downloads** pages, **metadata-only note edits** for contributors, plus **report** and **inline PDF view** endpoints from earlier iterations.  
- **Language:** **JavaScript only** (no TypeScript).  
- **Source of truth:** Base requirements in **`spec_v2.md`**; usability updates in **`spec_v3.md`** (download history array, personalized list, contributor upload management).

---

## 2. Tech stack

| Layer | Technology |
|--------|------------|
| Frontend | **React 18**, **Vite**, **React Router**, **Tailwind CSS**, **Axios** |
| Backend | **Node.js**, **Express.js** |
| Auth | **JWT** (Bearer token), **bcryptjs** for password hashing |
| Files | **Multer** — **PDF only**, stored on disk under `server/uploads/notes/` |
| Database | **MongoDB** (local), **Mongoose** ODM |

---

## 3. Repository layout (high level)

- **`server/`** — REST API (MVC-style: `models`, `controllers`, `routes`, `middlewares`, `utils`, `config`).  
- **`client/`** — Single-page React app (`src/pages`, `src/api`, `src/context`, `src/components`).  
- **`spec_v2.md`** / **`spec_v3.md`** — System specifications (v3 extends v2).  
- **`README.md`** — Short setup and run instructions.

---

## 4. Architecture

### 4.1 Backend (MVC)

- **Models:** Mongoose schemas for `User`, `Note`, `Comment`, and a **`Rating` model** (schema present for Phase 2; **no rating API in Phase 1**).  
- **Controllers:** Business logic for auth, users, notes, comments.  
- **Routes:** Mount under `/api/auth`, `/api/users`, `/api/notes`, `/api/comments`.  
- **Middlewares:**  
  - **Authentication:** Validates JWT, loads user (without password), attaches `req.user`.  
  - **`optionalAuthenticate`:** If a valid Bearer token is present, attaches `req.user`; if missing or invalid, continues without error (used for `GET /api/notes` personalization).
  - **Authorization:** `authorizeRoles(...roles)` — returns 403 if `req.user.role` is not in the list.  
  - **Upload:** Multer saves files with naming pattern **`timestamp_originalfilename`** (sanitized).  
  - **Errors:** Central handler for validation, duplicate key, cast errors, Multer errors, generic 500.

### 4.2 Frontend

- **Axios instance** with `baseURL` from `VITE_API_URL` (default `http://localhost:5000/api`).  
- **JWT** stored in **`localStorage` key `token`**, sent as `Authorization: Bearer <token>`.  
- **`AuthProvider`** loads `/auth/me` on mount if a token exists; exposes `user`, `login`, `register`, `logout`, `refreshUser`.  
- **`user.downloadedNoteIds`** is returned from auth endpoints for UI gating (see **View PDF** after downloading).
- **`PrivateRoute`** wraps protected pages: redirects to `/login` if not authenticated; optional **role whitelist** (e.g. upload only for contributor/admin).

### 4.3 CORS

- Server allows `CLIENT_URL` (default `http://localhost:5173`) with `credentials: true`.

---

## 5. User roles

| Role | Capabilities (implemented) |
|------|---------------------------|
| **student** | Browse/search/filter notes, **download** PDFs (JWT required), **view** PDFs via authenticated blob request, like notes, post/delete **own** comments, **My downloads** page. |
| **contributor** | Everything **student** can do **plus** upload notes, **My uploads** list, **edit metadata** (title, description, tags only), delete **own** notes. |
| **admin** | Can **delete any note**; **delete any user** (admin route); **delete any comment**; **update any user** including role (via user update API). Registration does **not** create admins — only `student` or `contributor` via register. |

**Registration:** Users choose **student** or **contributor** at signup. **Admin** must be assigned in the database or by an existing admin via `PUT /api/users/:id`.

---

## 6. Database (MongoDB collections)

### 6.1 Users

- Fields include: `name`, `email` (unique), `password` (hashed), `username` (unique), `role` (`student` | `contributor` | `admin`), `branch`, `semester`, `uploadsCount`, **`downloadedNotes`** (array of `ObjectId` refs to `Note`, append-on-download with `$addToSet`), timestamps.  
- **`uploadsCount`** is incremented when a contributor uploads a note and decremented when a note is deleted (with a guard so it does not go below zero).  
- When a **note is deleted**, that note id is **`$pull`ed** from every user’s `downloadedNotes`. Admin **delete user** also clears `downloadedNotes` for notes being removed in bulk.

### 6.2 Notes

- Fields include: `title`, `description`, `subject`, `branch`, `semester`, `fileUrl` (path to stored PDF), `uploadedBy` (reference to User), `downloads`, `likes`, `tags[]`, `isApproved`, timestamps.  
- **`fileUrl`** is stored as a web path like `/uploads/notes/<filename>`.

### 6.3 Comments

- `noteId`, `userId`, `comment` text, timestamps.  
- Indexed on `noteId` for listing.

### 6.4 Reports (moderation support)

- Collection **`reports`**: `noteId`, `userId`, `reason`, timestamps; unique `(noteId, userId)` so a user cannot report the same note twice.

### 6.5 Ratings (Phase 2 ready)

- Schema exists: `noteId`, `userId`, `rating` (1–5), unique pair `(noteId, userId)`. **No public API wired in Phase 1.**

### 6.6 Relations (summary)

- **Note → User** via `uploadedBy`.  
- **Comment → Note** and **Comment → User** via `noteId` and `userId`.  
- Deleting a **user** (admin): removes their **notes** (and files on disk), their **comments**, then the user document.

---

## 7. REST API reference

Base path: **`/api`**. Unless stated, **JSON** body; responses use `{ message }` or `{ user }`, `{ note }`, `{ notes }`, `{ comments }`, etc.

### 7.1 Health

- **`GET /api/health`** — `{ ok: true }`. No auth.

### 7.2 Auth (`/api/auth`)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/register` | No | Register; body: `name`, `email`, `password`, `username`, optional `branch`, `semester`, `role` (`student` or `contributor`). Returns `token` + `user` (**includes `downloadedNoteIds`**). |
| POST | `/login` | No | Body: `email`, `password`. Returns `token` + `user` (**includes `downloadedNoteIds`**). |
| GET | `/me` | **Bearer JWT** | Returns current user profile (no password), **including `downloadedNoteIds`**. |

**JWT payload** includes user id (as `sub`) and role; expiry from `JWT_EXPIRES_IN` (default 7 days).

### 7.3 Users (`/api/users`)

| Method | Path | Auth | Roles / rules |
|--------|------|------|----------------|
| GET | `/downloads` | Yes | **Logged-in user** — returns notes referenced in **`downloadedNotes`**, newest first, populated uploader summary. |
| GET | `/:id` | No | Public user profile (password omitted). |
| PUT | `/:id` | Yes | **Owner** can update self; **admin** can update anyone (including `role`). |
| DELETE | `/:id` | Yes | **Admin only** — deletes user, their notes (and files), their comments; clears **`downloadedNotes`** references to those notes on all users. |

### 7.4 Notes (`/api/notes`)

**Route order matters** on the server: static segments (`/upload`, `/search`, `/filter`, `/my-uploads`, `/download/:id`, `/view/:id`, …) are registered **before** `GET /:id`.

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/upload` | Yes | **Contributor or admin**. `multipart/form-data`: field **`file`** (PDF), plus `title`, `subject`, `branch`, `semester`, optional `description`, `tags` (string or array). |
| GET | `/search` | No | Query: `?q=` — searches title, description, subject, tags (regex, case-insensitive). |
| GET | `/filter` | No | Query: `branch`, `semester`, `subject` (subject partial match). |
| GET | `/my-uploads` | Yes | **Contributor or admin** — notes where `uploadedBy` is the current user. |
| GET | `/download/:id` | Yes | Streams PDF as **attachment**; **increments `downloads`**; **`$addToSet`** on current user’s **`downloadedNotes`**. |
| GET | `/view/:id` | Yes | Streams PDF as **inline** (browser viewer); **does not** increment `downloads`. |
| POST | `/:id/report` | Yes | Body: `{ reason }` — persists to **`reports`** collection (duplicate per user+note rejected). |
| POST | `/:id/like` | Yes | Increments `likes` by 1. |
| GET | `/:id` | No | Single note with populated uploader. |
| PUT | `/:id` | Yes | **Owner only** — **metadata only (v3): `title`, `description`, `tags`**; file cannot be changed; `subject` / `branch` / `semester` on body are ignored. |
| DELETE | `/:id` | Yes | **Owner or admin** — deletes file from disk and note document; adjusts uploader `uploadsCount`; **`$pull`s** note id from all users’ **`downloadedNotes`**. |
| GET | `/` | Optional JWT | **With valid JWT** and non-empty **branch** + numeric **semester**: list matching notes; **if none**, fall back to **all** notes. **Without JWT** (or incomplete profile): **all** notes, newest first. Uses **`optionalAuthenticate`**. |

### 7.5 Comments (`/api/comments`)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/` | Yes | Body: `noteId`, `comment`. |
| GET | `/:noteId` | No | All comments for that note (newest first), user populated. |
| DELETE | `/:id` | Yes | **Comment author or admin**. |

---

## 8. File upload rules

- **Directory:** `server/uploads/notes/` (created if missing).  
- **Type:** **PDF only** (`application/pdf`).  
- **Max size:** `MAX_FILE_SIZE_BYTES` (default **10 MB** in `.env.example`).  
- **Naming:** `timestamp_sanitizedOriginalName`.  
- **Static serving:** Express serves `GET /uploads/...` from the uploads folder.

---

## 9. Frontend pages and routes (client)

| Path | Access | Purpose |
|------|--------|---------|
| `/` | All | Redirects to `/notes`. |
| `/login` | Public | Login form → stores token, redirects (e.g. dashboard). |
| `/register` | Public | Register with role student/contributor. |
| `/notes` | Public (browse) | Lists notes; **logged-in** users get **personalized** default list from API (see above). **Search/filter** use separate endpoints. |
| `/notes/:id` | Public | Note detail: **Download PDF** / **View PDF** use **Axios + blob** so JWT is sent (`<a href>` not used). View shows after id is in **`user.downloadedNoteIds`**. Like/comments/report require login as before. |
| `/dashboard` | **Logged in** | Welcome + role, uploads count, branch, semester, shortcuts. |
| `/downloads` | **Logged in** | **My downloads** — `GET /api/users/downloads`. |
| `/my-uploads` | **Contributor or admin** | **My uploads** — `GET /api/notes/my-uploads`; **Edit metadata** modal → `PUT /api/notes/:id`. |
| `/upload` | **Contributor or admin** | Multipart upload form. |
| `*` | All | Redirect to `/notes`. |

**UI:** Tailwind-based layout; navbar shows Browse, Dashboard, **My downloads** (if logged in), **My uploads** + Upload (if contributor/admin), Login/Register or Logout. **`client/src/utils/pdfApi.js`** centralizes authenticated PDF blob download/view.

---

## 10. Environment variables

### Server (`server/.env`)

| Variable | Purpose |
|----------|---------|
| `PORT` | API port (default **5000**). |
| `MONGODB_URI` | e.g. `mongodb://127.0.0.1:27017/studyshare` |
| `JWT_SECRET` | **Required** at startup — app exits if missing. |
| `JWT_EXPIRES_IN` | Token lifetime (e.g. `7d`). |
| `MAX_FILE_SIZE_BYTES` | Multer limit. |
| `CLIENT_URL` | CORS origin for the Vite app. |

### Client (`client/.env`)

| Variable | Purpose |
|----------|---------|
| `VITE_API_URL` | Axios base URL (default `http://localhost:5000/api`). |

---

## 11. How to run (local)

**Prerequisites:** Node.js 18+, MongoDB running locally.

1. **MongoDB** listening on the URI used in `MONGODB_URI`.  
2. **Backend:** `cd server` → copy `.env.example` to `.env`, set `JWT_SECRET`, `npm install`, `npm run dev` (or `npm start`).  
3. **Frontend:** `cd client` → optional `.env` from `.env.example`, `npm install`, `npm run dev`.  

**URLs:** App **http://localhost:5173**, API **http://localhost:5000**, health **GET /api/health**.

**Production build (client):** `cd client && npm run build` → static output in `client/dist/`.

---

## 12. Security & behavior notes (for evaluators)

- Passwords are **hashed** (bcrypt); not returned from API.  
- **JWT** required for protected routes; invalid/expired token → **401**.  
- Wrong role → **403** where `authorizeRoles` applies.  
- **Download** and **inline view** PDF routes require **JWT**; the SPA uses **Axios** (`responseType: blob`) because a plain `<a href>` cannot send `Authorization` headers.  
- **Download** increments the note counter and appends the note id to **`User.downloadedNotes`** (`$addToSet`).  
- **Like** increments a counter only (no per-user deduplication in the schema — Phase 1 simplicity).  
- **Admin** capabilities are enforced on the server (not only hidden in the UI).

---

## 13. Phase 2 / future (from spec, not fully built)

- Rating UI and analytics, leaderboard, badges, admin dashboard, notifications, cloud storage, AI recommendations.  
- **`Rating` collection** is modeled but not exposed via API in Phase 1.

---

## 14. Quick Q&A (typical evaluator questions)

**Q: What stack is used?**  
A: React + Vite + Tailwind + Axios; Node + Express + JWT + Multer + Mongoose + MongoDB.

**Q: How is auth implemented?**  
A: JWT in `Authorization: Bearer`, stored client-side in `localStorage`; bcrypt for passwords.

**Q: Who can upload notes?**  
A: **Contributor** and **admin** only (`POST /api/notes/upload`).

**Q: Where are PDFs stored?**  
A: On disk under `server/uploads/notes/`, served under `/uploads/...`.

**Q: What collections exist?**  
A: Users, Notes, Comments, Reports, Ratings (schema only for ratings).

**Q: How do search and filter differ?**  
A: Search uses a single `q` across title/description/subject/tags; filter uses `branch`, `semester`, `subject` as separate query params.

**Q: Can students register as admin?**  
A: No — only `student` or `contributor` at registration.

---

*End of summary. For line-level behavior, see `spec_v2.md`, **`spec_v3.md`**, and the source under `server/` and `client/`.*
