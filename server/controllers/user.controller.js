const bcrypt = require("bcryptjs");
const User = require("../models/user.model");
const Note = require("../models/note.model");
const Comment = require("../models/comment.model");
const fs = require("fs");
const path = require("path");

async function getDownloads(req, res, next) {
  try {
    const user = await User.findById(req.user._id).select("downloadedNotes");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    const ids = user.downloadedNotes || [];
    if (ids.length === 0) {
      return res.json({ notes: [] });
    }
    const notes = await Note.find({ _id: { $in: ids } })
      .sort({ createdAt: -1 })
      .populate("uploadedBy", "name username");
    res.json({ notes });
  } catch (err) {
    next(err);
  }
}

async function getUser(req, res, next) {
  try {
    const user = await User.findById(req.params.id).select("-password");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.json({ user });
  } catch (err) {
    next(err);
  }
}

async function updateUser(req, res, next) {
  try {
    const targetId = req.params.id;
    const isSelf = req.user._id.toString() === targetId;
    const isAdmin = req.user.role === "admin";

    if (!isSelf && !isAdmin) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const { name, email, username, branch, semester, password, role } = req.body;
    const user = await User.findById(targetId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (name != null) user.name = name;
    if (email != null) user.email = email.toLowerCase();
    if (username != null) user.username = username;
    if (branch != null) user.branch = branch;
    if (semester != null) user.semester = Number(semester);
    if (password) {
      user.password = await bcrypt.hash(password, 10);
    }
    if (isAdmin && role && ["student", "contributor", "admin"].includes(role)) {
      user.role = role;
    }

    await user.save();
    const out = user.toObject();
    delete out.password;
    res.json({ user: out });
  } catch (err) {
    next(err);
  }
}

async function deleteUser(req, res, next) {
  try {
    const targetId = req.params.id;
    const user = await User.findById(targetId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const noteIdList = await Note.find({ uploadedBy: targetId }).distinct("_id");
    await User.updateMany({}, { $pull: { downloadedNotes: { $in: noteIdList } } });

    const notes = await Note.find({ uploadedBy: targetId });
    const uploadRoot = path.join(__dirname, "..", "uploads", "notes");
    for (const note of notes) {
      if (note.fileUrl) {
        const rel = note.fileUrl.replace(/^\/+/, "");
        const abs = path.join(__dirname, "..", rel);
        if (abs.startsWith(uploadRoot) && fs.existsSync(abs)) {
          fs.unlinkSync(abs);
        }
      }
    }

    await Note.deleteMany({ uploadedBy: targetId });
    await Comment.deleteMany({ userId: targetId });
    await User.findByIdAndDelete(targetId);

    res.json({ message: "User deleted" });
  } catch (err) {
    next(err);
  }
}

module.exports = { getDownloads, getUser, updateUser, deleteUser };
