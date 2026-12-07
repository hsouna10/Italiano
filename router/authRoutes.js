
const express = require("express");
const router = express.Router();

const {
  register,
  login,
  verifyEmail,
  resendVerification,
  requestPasswordReset,
  resetPassword,
} = require("../controlleur/authController");
const authRateLimit = require("../midelware/authRateLimit");

router.post("/register", authRateLimit, register);
router.post("/login", authRateLimit, login);
router.post("/verify-email", authRateLimit, verifyEmail);
router.post("/resend-verification", authRateLimit, resendVerification);
router.post("/forgot-password", authRateLimit, requestPasswordReset);
router.post("/reset-password", authRateLimit, resetPassword);

module.exports = router;
