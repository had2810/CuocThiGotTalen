const express = require("express");
const router = express.Router();

const authController = require("../controllers/authController");
const { validatorUserRegister } = require("../utils/validator");
const { validationResult } = require("express-validator");
const { Response } = require("../utils/responseHandler");

// Register
router.post("/register", validatorUserRegister, (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return Response(res, 400, false, { errors: errors.array() });
  }
  return authController.register(req, res, next);
});

// Login (email/password)
router.post("/login", (req, res, next) => authController.login(req, res, next));

// Login with Google
router.post("/login-google", (req, res, next) => authController.loginGoogle(req, res, next));

// Forgot password
router.post("/forgot-password", (req, res, next) => authController.forgotPassword(req, res, next));

// Reset password (with OTP)
router.post("/reset-password", (req, res, next) => authController.resetPassword(req, res, next));

// Logout
router.post("/logout", (req, res, next) => authController.logout(req, res, next));

// Verify OTP
router.post("/verify-otp", (req, res, next) => authController.verifyOTP(req, res, next));

// Resend OTP
router.post("/resend-otp", (req, res, next) => authController.resendOTP(req, res, next));

// Change password
router.put("/change-password/:userId", (req, res, next) => authController.changePassword(req, res, next));

// Get user info (refresh user data)
router.get("/user/:userId", (req, res, next) => authController.getUserInfo(req, res, next));

module.exports = router;
