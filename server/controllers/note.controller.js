const path = require("path");
const fs = require("fs");
const Note = require("../models/note.model");
const User = require("../models/user.model");
const Report = require("../models/report.model");

function parseTags(body) {
  if (Array.isArray(body.tags)) return body.tags.map(String).filter(Boolean);
  if (typeof body.tags === "string" && body.tags.trim()) {
    return body.tags.split(",").map((t) => t.trim()).filter(Boolean);
  }
  return [];
}

async function uploadNote(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "PDF file is required" });
    }

    const { title, description, subject, branch, semester } = req.body;
    if (!title || !subject || !branch || semester === undefined || semester === "") {
      return res.status(400).json({
        message: "title, subject, branch, and semester are required",
      });
    }

    const relPath = path.join("uploads", "notes", req.file.filename).replace(/\\/g, "/");
    const fileUrl = `/${relPath}`;

    const note = await Note.create({
      title,
      description: description || "",
      subject,
      branch,
      semester: Number(semester),
      fileUrl,
      uploadedBy: req.user._id,
      tags: parseTags(req.body),
    });

    await User.findByIdAndUpdate(req.user._id, { $inc: { uploadsCount: 1 } });

    const populated = await Note.findById(note._id).populate("uploadedBy", "name username email");
    res.status(201).json({ note: populated });
  } catch (err) {
    next(err);
  }
}

async function listNotes(req, res, next) {
  try {
    const populateUploader = { path: "uploadedBy", select: "name username" };
    const sort = { createdAt: -1 };

    const user = req.user;
    const hasProfile =
      user &&
      typeof user.branch === "string" &&
      user.branch.trim() !== "" &&
      user.semester != null &&
      !Number.isNaN(Number(user.semester));

    if (hasProfile) {
      let notes = await Note.find({
        branch: user.branch.trim(),
        semester: Number(user.semester),
      })
        .sort(sort)
        .populate(populateUploader);
      if (notes.length === 0) {
        notes = await Note.find().sort(sort).populate(populateUploader);
      }
      return res.json({ notes });
    }

    const notes = await Note.find().sort(sort).populate(populateUploader);
    res.json({ notes });
  } catch (err) {
    next(err);
  }
}

async function myUploads(req, res, next) {
  try {
    const notes = await Note.find({ uploadedBy: req.user._id })
      .sort({ createdAt: -1 })
      .populate("uploadedBy", "name username");
    res.json({ notes });
  } catch (err) {
    next(err);
  }
}

async function getNote(req, res, next) {
  try {
    const note = await Note.findById(req.params.id).populate("uploadedBy", "name username email");
    if (!note) {
      return res.status(404).json({ message: "Note not found" });
    }
    res.json({ note });
  } catch (err) {
    next(err);
  }
}

async function updateNote(req, res, next) {
  try {
    const note = await Note.findById(req.params.id);
    if (!note) {
      return res.status(404).json({ message: "Note not found" });
    }

    const isOwner = note.uploadedBy.toString() === req.user._id.toString();
    if (!isOwner) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const { title, description, tags } = req.body;
    if (title != null) note.title = title;
    if (description != null) note.description = description;
    if (tags !== undefined) note.tags = parseTags({ tags });

    await note.save();
    const populated = await Note.findById(note._id).populate("uploadedBy", "name username email");
    res.json({ note: populated });
  } catch (err) {
    next(err);
  }
}

async function deleteNote(req, res, next) {
  try {
    const note = await Note.findById(req.params.id);
    if (!note) {
      return res.status(404).json({ message: "Note not found" });
    }

    const isOwner = note.uploadedBy.toString() === req.user._id.toString();
    const isAdmin = req.user.role === "admin";
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const uploadRoot = path.join(__dirname, "..", "uploads", "notes");
    if (note.fileUrl) {
      const rel = note.fileUrl.replace(/^\/+/, "");
      const abs = path.join(__dirname, "..", rel);
      if (abs.startsWith(uploadRoot) && fs.existsSync(abs)) {
        fs.unlinkSync(abs);
      }
    }

    await User.updateOne(
      { _id: note.uploadedBy, uploadsCount: { $gt: 0 } },
      { $inc: { uploadsCount: -1 } }
    );
    const deletedId = note._id;
    await Note.findByIdAndDelete(deletedId);
    await User.updateMany({}, { $pull: { downloadedNotes: deletedId } });

    res.json({ message: "Note deleted" });
  } catch (err) {
    next(err);
  }
}

async function downloadNote(req, res, next) {
  try {
    const note = await Note.findById(req.params.id);
    if (!note) {
      return res.status(404).json({ message: "Note not found" });
    }

    const rel = note.fileUrl.replace(/^\/+/, "");
    const abs = path.join(__dirname, "..", rel);
    const uploadRoot = path.join(__dirname, "..", "uploads", "notes");
    if (!abs.startsWith(uploadRoot) || !fs.existsSync(abs)) {
      return res.status(404).json({ message: "File not found" });
    }

    note.downloads += 1;
    await note.save();

    await User.updateOne({ _id: req.user._id }, { $addToSet: { downloadedNotes: note._id } });

    const filename = path.basename(abs);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    fs.createReadStream(abs).pipe(res);
  } catch (err) {
    next(err);
  }
}

async function viewNote(req, res, next) {
  try {
    const note = await Note.findById(req.params.id);
    if (!note) {
      return res.status(404).json({ message: "Note not found" });
    }

    const rel = note.fileUrl.replace(/^\/+/, "");
    const abs = path.join(__dirname, "..", rel);
    const uploadRoot = path.join(__dirname, "..", "uploads", "notes");
    if (!abs.startsWith(uploadRoot) || !fs.existsSync(abs)) {
      return res.status(404).json({ message: "File not found" });
    }

    const filename = path.basename(abs);
    res.setHeader("Content-Type", "application/pdf");
    // Use inline so browsers render the PDF viewer instead of forcing download.
    res.setHeader("Content-Disposition", `inline; filename="${filename}"`);
    fs.createReadStream(abs).pipe(res);
  } catch (err) {
    next(err);
  }
}

async function reportNote(req, res, next) {
  try {
    const { reason } = req.body;
    const cleanReason = String(reason || "").trim();
    if (!cleanReason) {
      return res.status(400).json({ message: "Reason is required" });
    }

    const note = await Note.findById(req.params.id);
    if (!note) {
      return res.status(404).json({ message: "Note not found" });
    }

    try {
      await Report.create({
        noteId: req.params.id,
        userId: req.user._id,
        reason: cleanReason,
      });
    } catch (err) {
      if (err && err.code === 11000) {
        return res.status(400).json({ message: "You already reported this note" });
      }
      throw err;
    }

    res.status(201).json({ message: "Report submitted" });
  } catch (err) {
    next(err);
  }
}

async function likeNote(req, res, next) {
  try {
    const note = await Note.findById(req.params.id);
    if (!note) {
      return res.status(404).json({ message: "Note not found" });
    }
    note.likes += 1;
    await note.save();
    res.json({ likes: note.likes });
  } catch (err) {
    next(err);
  }
}

async function searchNotes(req, res, next) {
  try {
    const q = (req.query.q || "").trim();
    if (!q) {
      return res.json({ notes: [] });
    }
    const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    const notes = await Note.find({
      $or: [{ title: regex }, { description: regex }, { subject: regex }, { tags: regex }],
    })
      .sort({ createdAt: -1 })
      .populate("uploadedBy", "name username");
    res.json({ notes });
  } catch (err) {
    next(err);
  }
}

async function filterNotes(req, res, next) {
  try {
    const filter = {};
    if (req.query.branch) filter.branch = req.query.branch;
    if (req.query.semester !== undefined && req.query.semester !== "") {
      filter.semester = Number(req.query.semester);
    }
    if (req.query.subject) {
      filter.subject = new RegExp(
        String(req.query.subject).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        "i"
      );
    }

    const notes = await Note.find(filter)
      .sort({ createdAt: -1 })
      .populate("uploadedBy", "name username");
    res.json({ notes });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  uploadNote,
  listNotes,
  myUploads,
  getNote,
  updateNote,
  deleteNote,
  downloadNote,
  viewNote,
  reportNote,
  likeNote,
  searchNotes,
  filterNotes,
};
