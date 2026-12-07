const express = require("express");
const router = express.Router();
const { protect, requireAdmin } = require("../midelware/authMiddleware");
const notificationController = require("../controlleur/notificationController");
const authRateLimit = require("../midelware/authRateLimit");

router.get("/public-key", protect, notificationController.getPublicKey);
router.post("/subscribe", protect, notificationController.subscribe);
router.post("/unsubscribe", protect, notificationController.unsubscribe);
router.post("/test", protect, notificationController.sendTest);
router.post("/broadcast", protect, requireAdmin, authRateLimit, notificationController.broadcast);

module.exports = router;