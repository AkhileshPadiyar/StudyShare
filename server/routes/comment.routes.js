const express = require("express");
const router = express.Router();
const commentController = require("../controllers/comment.controller");
const { authenticate } = require("../middlewares/auth.middleware");

router.post("/", authenticate, commentController.createComment);
router.get("/:noteId", commentController.listCommentsForNote);
router.delete("/:id", authenticate, commentController.deleteComment);

module.exports = router;
