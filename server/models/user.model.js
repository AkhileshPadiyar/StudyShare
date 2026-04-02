const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6 },
    username: { type: String, required: true, unique: true, trim: true },
    role: {
      type: String,
      enum: ["student", "contributor", "admin"],
      default: "student",
    },
    branch: { type: String, default: "" },
    semester: { type: Number, default: 1 },
    uploadsCount: { type: Number, default: 0 },
    downloadedNotes: [{ type: mongoose.Schema.Types.ObjectId, ref: "Note" }],
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
