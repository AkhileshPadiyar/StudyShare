# StudyShare - System Specification (V2 - Production Ready)

## 📌 Overview
StudyShare is a centralized student notes sharing platform with role-based access control.

This version includes:
- Proper role system (student, contributor, admin)
- Scalable schema design
- Clean API structure
- Phase 2/3 ready architecture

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
- MongoDB (Local Server)

File Storage:
- Local storage using Multer

Language:
- JavaScript ONLY (No TypeScript)

---

## 👥 User Roles

### 1. Student
- Browse, search, download notes
- Like & comment

### 2. Contributor
- All student permissions +
- Upload, edit, delete own notes

### 3. Admin (Phase 2)
- Manage users
- Delete any content
- Moderate platform

---

## 📂 Database Schema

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
  isApproved: { type: Boolean, default: true }, // future moderation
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

### Ratings Collection (Phase 2 Ready)
```js
{
  _id: ObjectId,
  noteId: ObjectId,
  userId: ObjectId,
  rating: Number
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

## 🔌 API Endpoints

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
PUT /api/notes/:id (owner)  
DELETE /api/notes/:id (owner/admin)

---

### 📥 Download
GET /api/notes/download/:id  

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

## 🚀 Phase 1 Features

- Auth system
- Role-based access
- Upload/download notes
- Search & filter
- Comments & likes

---

## 🔮 Phase 2 / Phase 3 Roadmap

- Rating UI + analytics
- Leaderboard (top contributors)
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

## 📌 Notes for AI Agent

- Use MVC pattern
- Keep controllers clean
- Use middleware for auth & roles
- Keep schema extensible
- a proper .env file for all confidential keys

---

## ✅ Goal

A scalable full-stack app with clean architecture and upgrade-ready design.
