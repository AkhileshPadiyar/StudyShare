# StudyShare - System Specification (V3 - Updated)

## 📌 Overview
StudyShare is a centralized student notes sharing platform with role-based access control.

This version introduces usability-focused enhancements for both students and contributors.

---

## 🆕 Newly Added Features

### 👤 Student
1. My Downloads Page (download history tracking)
2. Default Personalized Filters (branch & semester based)

### 🧑‍💻 Contributor
1. My Uploads Page
2. Edit Note Metadata (without re-upload)

---

## 🏗 Tech Stack

Frontend:
- React.js
- Tailwind CSS
- Axios

Backend:
- Node.js
- Express.js
- JWT Authentication
- bcrypt

Database:
- MongoDB

File Storage:
- Local storage using Multer

Language:
- JavaScript ONLY

---

## 👥 User Roles

### 1. Student
- Browse, search, download notes
- Like & comment
- View download history
- Get personalized notes feed

### 2. Contributor
- All student permissions +
- Upload, edit, delete own notes
- View own uploaded notes
- Edit metadata without file re-upload

### 3. Admin (Phase 2)
- Manage users
- Delete any content
- Moderate platform

---

## 📂 Database Schema (Updated)

### Users Collection
```js
{
  _id: ObjectId,
  name: String,
  email: { type: String, unique: true },
  password: String,
  username: { type: String, unique: true },
  role: {
    type: String,
    enum: ["student", "contributor", "admin"],
    default: "student"
  },
  branch: String,
  semester: Number,
  uploadsCount: { type: Number, default: 0 },

  // NEW FIELD
  downloadedNotes: [{ type: ObjectId, ref: "Note" }],

  createdAt: Date,
  updatedAt: Date
}
```

---

### Notes Collection
```js
{
  _id: ObjectId,
  title: String,
  description: String,
  subject: String,
  branch: String,
  semester: Number,
  fileUrl: String,
  uploadedBy: ObjectId,
  downloads: { type: Number, default: 0 },
  likes: { type: Number, default: 0 },
  tags: [String],
  isApproved: { type: Boolean, default: true },
  createdAt: Date,
  updatedAt: Date
}
```

---

### Comments Collection
```js
{
  _id: ObjectId,
  noteId: ObjectId,
  userId: ObjectId,
  comment: String,
  createdAt: Date
}
```

---

## 🔐 Middleware Design

### Auth Middleware
- Verify JWT
- Attach user to request

### Role Middleware
```js
const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: "Forbidden" });
    }
    next();
  };
};
```

---

## 🔌 API Endpoints (Updated)

### 🔐 Auth
POST /api/auth/register  
POST /api/auth/login  
GET /api/auth/me  

---

### 👤 Users
GET /api/users/:id  
PUT /api/users/:id  
DELETE /api/users/:id (admin)

---

### 📄 Notes
POST /api/notes/upload (contributor only)  
GET /api/notes  
GET /api/notes/:id  
PUT /api/notes/:id (owner - metadata only)  
DELETE /api/notes/:id (owner/admin)

---

### 📥 Download (UPDATED)
GET /api/notes/download/:id  

**Logic Update:**
- Increment downloads count
- Add noteId to user's downloadedNotes array (avoid duplicates)

---

### 📂 Student Features

#### Get Download History
GET /api/users/downloads

Response:
- List of notes from downloadedNotes

---

### 📋 Contributor Features

#### Get My Uploads
GET /api/notes/my-uploads

Query:
- Filter by uploadedBy = logged-in user

---

### ❤️ Interactions
POST /api/notes/:id/like  
POST /api/comments  
GET /api/comments/:noteId  
DELETE /api/comments/:id  

---

### 🔍 Search
GET /api/notes/search?q=  
GET /api/notes/filter?branch=&semester=&subject=

---

## 🧠 Business Logic Updates

### Personalized Notes Feed
When fetching notes:
- Automatically apply:
  - branch = user.branch
  - semester = user.semester

Fallback:
- If no results → return all notes

---

### Edit Note Metadata
- Allow updating:
  - title
  - description
  - tags
- Do NOT allow file change

---

## 📁 File Upload Rules

- Folder: `/uploads/notes/`
- File type: PDF only
- Max size: configurable
- Naming: timestamp_filename

---

## 🧱 Project Structure (Backend)

```
/server
  /controllers
  /models
  /routes
  /middlewares
  /utils
  /uploads
  app.js
```

---

## 🚀 Phase 1 Features (Updated)

- Auth system
- Role-based access
- Upload/download notes
- Search & filter
- Comments & likes
- Download history
- Personalized feed
- Contributor uploads management
- Metadata editing

---

## 🔮 Phase 2 / Phase 3 Roadmap

- Rating UI + analytics
- Leaderboard
- Badge system
- Admin dashboard
- Notifications
- Cloud storage
- AI recommendations

---

## ⚠️ Assumptions

- Single institution
- Only PDF uploads
- ~5000 users

---

## ✅ Goal

A scalable full-stack app with clean architecture and practical usability improvements.

