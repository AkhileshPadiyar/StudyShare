const bcrypt = require("bcryptjs");
const User = require("../models/user.model");
const { signToken } = require("../utils/jwt.util");

function userResponsePayload(userDoc) {
  const downloadedNoteIds = (userDoc.downloadedNotes || []).map((id) => String(id));
  return {
    id: userDoc._id,
    name: userDoc.name,
    email: userDoc.email,
    username: userDoc.username,
    role: userDoc.role,
    branch: userDoc.branch,
    semester: userDoc.semester,
    uploadsCount: userDoc.uploadsCount,
    downloadedNoteIds,
  };
}

async function register(req, res, next) {
  try {
    const { name, email, password, username, branch, semester, role } = req.body;

    if (!name || !email || !password || !username) {
      return res.status(400).json({ message: "name, email, password, and username are required" });
    }

    let finalRole = "student";
    if (role === "contributor") {
      finalRole = "contributor";
    } else if (role === "student" || role === undefined || role === null) {
      finalRole = "student";
    } else {
      return res.status(400).json({ message: "Invalid role for registration" });
    }

    const hashed = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      email,
      password: hashed,
      username,
      branch: branch || "",
      semester: semester != null ? Number(semester) : 1,
      role: finalRole,
    });

    const token = signToken({ sub: user._id.toString(), role: user.role });
    res.status(201).json({
      token,
      user: userResponsePayload(user),
    });
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: "email and password are required" });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const ok = await bcrypt.compare(password, user.password);
    if (!ok) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const token = signToken({ sub: user._id.toString(), role: user.role });
    res.json({
      token,
      user: userResponsePayload(user),
    });
  } catch (err) {
    next(err);
  }
}

async function me(req, res) {
  res.json({
    user: {
      ...userResponsePayload(req.user),
      createdAt: req.user.createdAt,
    },
  });
}

module.exports = { register, login, me };
