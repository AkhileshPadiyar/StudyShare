const mongoose = require("mongoose");

const reportSchema = new mongoose.Schema(
  {
    noteId: { type: mongoose.Schema.Types.ObjectId, ref: "Note", required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    reason: { type: String, required: true, trim: true, maxlength: 2000 },
  },
  { timestamps: true }
);

// Prevent duplicate reports per user for the same note.
reportSchema.index({ noteId: 1, userId: 1 }, { unique: true });

module.exports = mongoose.model("Report", reportSchema);
