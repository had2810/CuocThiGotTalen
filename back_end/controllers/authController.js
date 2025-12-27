const User = require("../schemas/accounts/user.model");
const Permission = require("../schemas/accounts/permissions.model");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { Response } = require("../utils/responseHandler");
const { sendMail } = require("../services/emailService");

// Hàm tạo OTP 6 số
function generateOTP() {
	return Math.floor(100000 + Math.random() * 900000).toString();
}

const authController = {
	// Register - Mặc định role là "user"
	register: async (req, res) => {
		try {
			console.log("📝 Register request body:", req.body);
			
			const { fullName, email, password } = req.body;

			// Validation
			if (!email) {
				console.log("❌ Email missing");
				return Response(res, 400, false, { message: "Email is required" });
			}
			if (!password) {
				console.log("❌ Password missing");
				return Response(res, 400, false, { message: "Password is required" });
			}
			if (password.length < 8) {
				console.log("❌ Password too short:", password.length);
				return Response(res, 400, false, { message: "Password must be at least 8 characters" });
			}

			console.log("✅ Validation passed");

			// Check if email already exists
			const existingUser = await User.findOne({ email, isDeleted: false });
			if (existingUser) {
				console.log("❌ Email already exists:", email);
				return Response(res, 400, false, { message: "Email already exists" });
			}

			console.log("✅ Email available");

			// Tìm role "user" mặc định
			let userRole = await Permission.findOne({ role: "User", isDeleted: false });
			
			// Nếu chưa có role "user", tạo mới
			if (!userRole) {
				userRole = await Permission.create({ role: "User" });
				console.log("✅ Created default 'user' role:", userRole._id);
			} else {
				console.log("✅ Found user role:", userRole._id);
			}

			// Create new user
			const otp = generateOTP();
			const otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 phút

			const user = new User({
				fullName: fullName || "",
				email,
				password, // sẽ được hash tự động bởi pre-save hook
				role: userRole._id,
				status: "active",
				active: false, // Chưa kích hoạt
				otp: otp,
				otpExpiry: otpExpiry,
			});

			console.log("💾 Saving user...");
			await user.save();
			console.log("✅ User saved:", user._id);

			// Gửi email OTP
			try {
				await sendMail(email, "otpVerification", fullName || "Người dùng", otp);
				console.log("✅ OTP email sent to:", email);
			} catch (emailError) {
				console.error("❌ Failed to send OTP email:", emailError);
				// Vẫn cho phép đăng ký thành công dù email fail
			}

			// Lấy user đã tạo (không có password và otp)
			const createdUser = await User.findById(user._id)
				.populate("role", "role")
				.select("-password -otp -otpExpiry");

			console.log("✅ Register successful:", createdUser.email);
			
			return Response(res, 201, true, {
				message: "Register successfully. Please check your email for OTP verification.",
				user: createdUser,
			});
		} catch (error) {
			console.error("❌ Register error:", error);
			console.error("Error stack:", error.stack);
			return Response(res, 500, false, { message: error.message });
		}
	},

	// Login
	login: async (req, res) => {
		try {
			console.log("🔐 Login request:", req.body.email);
			
			const { email, password } = req.body;

			// Validation
			if (!email) {
				console.log("❌ Email missing");
				return Response(res, 400, false, { message: "Email is required" });
			}
			if (!password) {
				console.log("❌ Password missing");
				return Response(res, 400, false, { message: "Password is required" });
			}

			// Tìm user (bao gồm cả password để so sánh)
			const user = await User.findOne({ email, isDeleted: false })
				.populate("role", "role")
				.select("+password"); // Lấy cả password để verify

			if (!user) {
				console.log("❌ User not found:", email);
				return Response(res, 401, false, { message: "Invalid email or password" });
			}

			console.log("✅ User found:", user.email, "Role:", user.role.role);

			// Check if account is activated
			if (!user.active) {
				console.log("❌ Account not activated");
				
				// Lấy user data không có password để trả về frontend
				const userData = await User.findById(user._id)
					.populate("role", "role")
					.select("-password -otp -otpExpiry");
				
				return Response(res, 401, false, { 
					message: "Tài khoản chưa được kích hoạt. Vui lòng xác thực mã OTP.",
					requireOTP: true,
					user: userData
				});
			}

			// Check status
			if (user.status !== "active") {
				console.log("❌ Account inactive");
				return Response(res, 401, false, { message: "Account is inactive" });
			}

			// Verify password
			const isPasswordValid = await bcrypt.compare(password, user.password);
			if (!isPasswordValid) {
				console.log("❌ Invalid password");
				return Response(res, 401, false, { message: "Invalid email or password" });
			}

			console.log("✅ Password valid");

			// Generate JWT token
			const JWT_SECRET = process.env.JWT_SECRET || "NNPTUD";
			const token = jwt.sign(
				{ 
					id: user._id.toString(),
					email: user.email,
					role: user.role.role || user.role
				},
				JWT_SECRET,
				{ expiresIn: "7d" } // Token hết hạn sau 7 ngày
			);

		// Remove password from response
		const userResponse = {
			id: user._id,
			fullName: user.fullName,
			email: user.email,
			avatar_url: user.avatar_url,
			role: user.role,
			status: user.status,
			loyaltyPoints: user.loyaltyPoints || 0,
			createdAt: user.createdAt,
		};			console.log("✅ Login successful:", user.email);
			console.log("✅ Token generated");

			return Response(res, 200, true, {
				message: "Login successfully",
				user: userResponse,
				token: token,
			});
		} catch (error) {
			console.error("❌ Login error:", error);
			console.error("Error stack:", error.stack);
			return Response(res, 500, false, { message: error.message });
		}
	},

	// Login with Google (placeholder - cần implement OAuth)
	loginGoogle: async (req, res) => {
		try {
			return Response(res, 501, false, { message: "Google login not implemented yet" });
		} catch (error) {
			return Response(res, 500, false, { message: error.message });
		}
	},

	// Forgot password - Gửi OTP
	forgotPassword: async (req, res) => {
		try {
			console.log("🔐 Forgot password request:", req.body.email);
			
			const { email } = req.body;
			if (!email) {
				console.log("❌ Email missing");
				return Response(res, 400, false, { message: "Email is required" });
			}

			const user = await User.findOne({ email, isDeleted: false });
			if (!user) {
				console.log("❌ User not found:", email);
				// Không nói user không tồn tại vì lý do bảo mật
				return Response(res, 200, true, { message: "Nếu email tồn tại, mã OTP đã được gửi" });
			}

			// Generate OTP
			const otp = generateOTP();
			const otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 phút

			user.otp = otp;
			user.otpExpiry = otpExpiry;
			await user.save();

			// Gửi email OTP
			try {
				await sendMail(email, "forgotPassword", user.fullName || "Người dùng", otp);
				console.log("✅ OTP email sent to:", email);
			} catch (emailError) {
				console.error("❌ Failed to send OTP email:", emailError);
				return Response(res, 500, false, { message: "Failed to send OTP email" });
			}

			return Response(res, 200, true, { 
				message: "Mã OTP đã được gửi đến email của bạn",
				email: email
			});
		} catch (error) {
			console.error("❌ Forgot password error:", error);
			return Response(res, 500, false, { message: error.message });
		}
	},

	// Reset password với OTP
	resetPassword: async (req, res) => {
		try {
			console.log("🔐 Reset password request:", req.body.email);
			
			const { email, otp, newPassword } = req.body;

			// Validation
			if (!email) {
				console.log("❌ Email missing");
				return Response(res, 400, false, { message: "Email is required" });
			}
			if (!otp) {
				console.log("❌ OTP missing");
				return Response(res, 400, false, { message: "OTP is required" });
			}
			if (!newPassword) {
				console.log("❌ New password missing");
				return Response(res, 400, false, { message: "New password is required" });
			}
			if (newPassword.length < 8) {
				console.log("❌ New password too short");
				return Response(res, 400, false, { message: "Password must be at least 8 characters" });
			}

			// Tìm user
			const user = await User.findOne({ email, isDeleted: false });
			if (!user) {
				console.log("❌ User not found:", email);
				return Response(res, 404, false, { message: "User not found" });
			}

			// Check OTP
			if (!user.otp || user.otp !== otp) {
				console.log("❌ Invalid OTP");
				return Response(res, 401, false, { message: "Invalid OTP" });
			}

			// Check OTP expiry
			if (!user.otpExpiry || new Date() > user.otpExpiry) {
				console.log("❌ OTP expired");
				return Response(res, 401, false, { message: "OTP expired. Please request a new one." });
			}

			// Reset password (pre-save hook sẽ hash tự động)
			user.password = newPassword;
			user.otp = null;
			user.otpExpiry = null;
			await user.save();

			console.log("✅ Password reset successfully for:", user.email);

			return Response(res, 200, true, {
				message: "Password reset successfully. You can now login with your new password.",
			});
		} catch (error) {
			console.error("❌ Reset password error:", error);
			return Response(res, 500, false, { message: error.message });
		}
	},

	// Logout (placeholder - nếu dùng JWT sẽ xử lý ở client)
	logout: async (req, res) => {
		try {
			return Response(res, 200, true, { message: "Logout successfully" });
		} catch (error) {
			return Response(res, 500, false, { message: error.message });
		}
	},

	// Verify OTP
	verifyOTP: async (req, res) => {
		try {
			console.log("🔐 Verify OTP request:", req.body.email);
			
			const { email, otp } = req.body;

			// Validation
			if (!email) {
				console.log("❌ Email missing");
				return Response(res, 400, false, { message: "Email is required" });
			}
			if (!otp) {
				console.log("❌ OTP missing");
				return Response(res, 400, false, { message: "OTP is required" });
			}

			// Tìm user
			const user = await User.findOne({ email, isDeleted: false });
			if (!user) {
				console.log("❌ User not found:", email);
				return Response(res, 404, false, { message: "User not found" });
			}

			// Check if already activated
			if (user.active) {
				console.log("⚠️ Account already activated");
				return Response(res, 400, false, { message: "Account already activated" });
			}

			// Check OTP
			if (!user.otp || user.otp !== otp) {
				console.log("❌ Invalid OTP");
				return Response(res, 401, false, { message: "Invalid OTP" });
			}

			// Check OTP expiry
			if (!user.otpExpiry || new Date() > user.otpExpiry) {
				console.log("❌ OTP expired");
				return Response(res, 401, false, { message: "OTP expired. Please request a new one." });
			}

			// Activate account
			user.active = true;
			user.otp = null;
			user.otpExpiry = null;
			await user.save();

			console.log("✅ Account activated:", user.email);

			// Lấy user data để trả về (không có password)
			const userData = await User.findById(user._id)
				.populate("role", "role")
				.select("-password -otp -otpExpiry");

			return Response(res, 200, true, {
				message: "Account activated successfully. You can now login.",
				user: userData,
			});
		} catch (error) {
			console.error("❌ Verify OTP error:", error);
			return Response(res, 500, false, { message: error.message });
		}
	},

	// Resend OTP
	resendOTP: async (req, res) => {
		try {
			console.log("📧 Resend OTP request:", req.body.email);
			
			const { email } = req.body;

			// Validation
			if (!email) {
				console.log("❌ Email missing");
				return Response(res, 400, false, { message: "Email is required" });
			}

			// Tìm user
			const user = await User.findOne({ email, isDeleted: false });
			if (!user) {
				console.log("❌ User not found:", email);
				return Response(res, 404, false, { message: "User not found" });
			}

			// Check if already activated
			if (user.active) {
				console.log("⚠️ Account already activated");
				return Response(res, 400, false, { message: "Account already activated" });
			}

			// Generate new OTP
			const otp = generateOTP();
			const otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 phút

			user.otp = otp;
			user.otpExpiry = otpExpiry;
			await user.save();

			// Gửi email OTP
			try {
				await sendMail(email, "otpVerification", user.fullName || "Người dùng", otp);
				console.log("✅ New OTP email sent to:", email);
			} catch (emailError) {
				console.error("❌ Failed to send OTP email:", emailError);
				return Response(res, 500, false, { message: "Failed to send OTP email" });
			}

			return Response(res, 200, true, {
				message: "New OTP has been sent to your email.",
			});
		} catch (error) {
			console.error("❌ Resend OTP error:", error);
			return Response(res, 500, false, { message: error.message });
		}
	},

	// Change Password
	changePassword: async (req, res) => {
		try {
			console.log("🔐 Change password request for user:", req.params.userId);
			
			const { userId } = req.params;
			const { currentPassword, newPassword } = req.body;

			// Validation
			if (!currentPassword) {
				console.log("❌ Current password missing");
				return Response(res, 400, false, { message: "Current password is required" });
			}
			if (!newPassword) {
				console.log("❌ New password missing");
				return Response(res, 400, false, { message: "New password is required" });
			}
			if (newPassword.length < 8) {
				console.log("❌ New password too short");
				return Response(res, 400, false, { message: "New password must be at least 8 characters" });
			}

			// Tìm user (bao gồm password)
			const user = await User.findOne({ _id: userId, isDeleted: false }).select("+password");
			if (!user) {
				console.log("❌ User not found");
				return Response(res, 404, false, { message: "User not found" });
			}

			// Verify current password
			const isPasswordValid = await bcrypt.compare(currentPassword, user.password);
			if (!isPasswordValid) {
				console.log("❌ Current password invalid");
				return Response(res, 401, false, { message: "Current password is incorrect" });
			}

			// Update password (pre-save hook sẽ hash tự động)
			user.password = newPassword;
			await user.save();

		console.log("✅ Password changed successfully for:", user.email);

		return Response(res, 200, true, {
			message: "Password changed successfully",
		});
	} catch (error) {
		console.error("❌ Change password error:", error);
		return Response(res, 500, false, { message: error.message });
	}
},

// Get current user info (refresh user data)
getUserInfo: async (req, res) => {
	try {
		const userId = req.user?.id || req.params.userId;
		
		if (!userId) {
			return Response(res, 400, false, { message: "User ID is required" });
		}

		const user = await User.findOne({ _id: userId, isDeleted: false })
			.populate("role", "role permissions");

		if (!user) {
			return Response(res, 404, false, { message: "User not found" });
		}

		const userResponse = {
			id: user._id,
			fullName: user.fullName,
			email: user.email,
			avatar_url: user.avatar_url,
			role: user.role,
			status: user.status,
			loyaltyPoints: user.loyaltyPoints || 0,
			createdAt: user.createdAt,
		};

		return Response(res, 200, true, userResponse);
	} catch (error) {
		console.error("❌ Get user info error:", error);
		return Response(res, 500, false, { message: error.message });
	}
},
};module.exports = authController;
