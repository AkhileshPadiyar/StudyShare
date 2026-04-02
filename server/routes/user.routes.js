const express = require("express");
const router = express.Router();
const userController = require("../controllers/user.controller");
const { authenticate } = require("../middlewares/auth.middleware");
const { authorizeRoles } = require("../middlewares/role.middleware");

router.get("/downloads", authenticate, userController.getDownloads);
router.get("/:id", userController.getUser);
router.put("/:id", authenticate, userController.updateUser);
router.delete("/:id", authenticate, authorizeRoles("admin"), userController.deleteUser);

module.exports = router;
