const mongoose = require("mongoose");
const bcrypt = require("bcrypt");

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: false,
    },
    password: {
      type: String,
      required: false,
      minlength: 8,
      select: false,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      minlength: 6,
      maxlength: 50,
    },
    avatar_url: {
      type: String,
    },
    active: {
      type: Boolean,
      default: false, // Mặc định chưa kích hoạt
    },
    otp: {
      type: String,
      default: null,
    },
    otpExpiry: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      enum: ["active", "inactive"],
      default: "active",
    },
    role: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Permission",
      required: true,
      default: null,
    },
    isDeleted: { type: Boolean, default: false },
    // Forgot password token and expiry
    forgotPasswordToken: { type: String, default: "" },
    forgotPasswordTokenExp: { type: Date, default: null },
    
    // Loyalty points (điểm tích lũy)
    loyaltyPoints: { type: Number, default: 0 },
    
    // Points history
    pointsHistory: [{
      type: { 
        type: String, 
        enum: ['earn', 'use', 'pending_use', 'admin_add', 'admin_subtract'],
        required: true 
      },
      points: { type: Number, required: true },
      orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
      description: { type: String },
      createdAt: { type: Date, default: Date.now }
    }],
  },
  { 
    timestamps: true,
    toJSON: {
      transform: function(doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        return ret;
      }
    }
  }
);

// Middleware to hash password before saving
userSchema.pre("save", async function (next) {
  try {
    if (this.isModified("password")) {
      const salt = await bcrypt.genSalt(10);
      this.password = await bcrypt.hash(this.password, salt);
    }
    next();
  } catch (error) {
    next(error);
  }
});

// Static methods for different user types
userSchema.statics.createAdmin = function (userData) {
  return this.create({ ...userData, role: 1 });
};

userSchema.statics.createEmployee = function (userData) {
  // Nếu truyền role là 3 thì tạo tư vấn viên, còn lại là nhân viên
  let role = 2;
  if (userData.role === 3 || userData.role === "3") role = 3;
  return this.create({ ...userData, role });
};

userSchema.statics.createUser = function (userData) {
  return this.create({ ...userData, role: 4 });
};

// Instance methods to check user type
userSchema.methods.isAdmin = function () {
  return this.role === 1;
};

userSchema.methods.isEmployee = function () {
  return this.role === 2;
};

userSchema.methods.isUser = function () {
  return this.role === 4;
};

// Virtual for user type name
userSchema.virtual("userType").get(function () {
  switch (this.role) {
    case 1:
      return "Admin";
    case 2:
      return "Employee";
    case 3:
      return "Consultant";
    case 4:
      return "User";
    default:
      return "Unknown";
  }
});

const User = mongoose.model("User", userSchema);

// Export both the model and the schema for flexibility
module.exports = User;
module.exports.UserSchema = userSchema;