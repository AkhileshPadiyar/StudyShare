const express = require("express");
const router = express.Router();
const noteController = require("../controllers/note.controller");
const { authenticate, optionalAuthenticate } = require("../middlewares/auth.middleware");
const { authorizeRoles } = require("../middlewares/role.middleware");
const { uploadPdf } = require("../middlewares/upload.middleware");

router.post(
  "/upload",
  authenticate,
  authorizeRoles("contributor", "admin"),
  uploadPdf.single("file"),
  noteController.uploadNote
);

router.get("/search", noteController.searchNotes);
router.get("/filter", noteController.filterNotes);
router.get(
  "/my-uploads",
  authenticate,
  authorizeRoles("contributor", "admin"),
  noteController.myUploads
);
router.get("/download/:id", authenticate, noteController.downloadNote);
router.post("/:id/like", authenticate, noteController.likeNote);
router.get("/view/:id", authenticate, noteController.viewNote);
router.post("/:id/report", authenticate, noteController.reportNote);
router.get("/:id", noteController.getNote);
router.put("/:id", authenticate, noteController.updateNote);
router.delete("/:id", authenticate, noteController.deleteNote);
router.get("/", optionalAuthenticate, noteController.listNotes);

module.exports = router;
