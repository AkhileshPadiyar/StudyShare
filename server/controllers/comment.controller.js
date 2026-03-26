const Comment = require("../models/comment.model");
const Note = require("../models/note.model");

async function createComment(req, res, next) {
  try {
    const { noteId, comment } = req.body;
    if (!noteId || !comment) {
      return res.status(400).json({ message: "noteId and comment are required" });
    }

    const note = await Note.findById(noteId);
    if (!note) {
      return res.status(404).json({ message: "Note not found" });
    }

    const doc = await Comment.create({
      noteId,
      userId: req.user._id,
      comment: String(comment).trim(),
    });

    const populated = await Comment.findById(doc._id).populate("userId", "name username");
    res.status(201).json({ comment: populated });
  } catch (err) {
    next(err);
  }
}

async function listCommentsForNote(req, res, next) {
  try {
    const { noteId } = req.params;
    const note = await Note.findById(noteId);
    if (!note) {
      return res.status(404).json({ message: "Note not found" });
    }

    const comments = await Comment.find({ noteId })
      .sort({ createdAt: -1 })
      .populate("userId", "name username");
    res.json({ comments });
  } catch (err) {
    next(err);
  }
}

async function deleteComment(req, res, next) {
  try {
    const comment = await Comment.findById(req.params.id);
    if (!comment) {
      return res.status(404).json({ message: "Comment not found" });
    }

    const isAuthor = comment.userId.toString() === req.user._id.toString();
    const isAdmin = req.user.role === "admin";
    if (!isAuthor && !isAdmin) {
      return res.status(403).json({ message: "Forbidden" });
    }

    await Comment.findByIdAndDelete(req.params.id);
    res.json({ message: "Comment deleted" });
  } catch (err) {
    next(err);
  }
}

module.exports = { createComment, listCommentsForNote, deleteComment };
