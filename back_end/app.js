var createError = require('http-errors');
var express = require('express');
var path = require('path');
var cookieParser = require('cookie-parser');
var logger = require('morgan');
let mongoose = require("mongoose");
var cors = require('cors');
const dotenv = require('dotenv');

// Load .env file từ back_end directory
dotenv.config({ path: path.join(__dirname, '.env') });

var app = express();
// Routes (use project routes under BackEnd/routes)


const categoriesRoute = require("./routes/catalogs/categoriesRouter");
const productsRoute = require("./routes/catalogs/productsRouter");
const reviewRoute = require("./routes/catalogs/reviewRouter");
const bannersRoute = require("./routes/catalogs/bannersRouter");
const favoritesRoute = require("./routes/catalogs/favoritesRouter");
const menusRoute = require("./routes/catalogs/menusRouter");
const usersRoute = require("./routes/accounts/usersRouter");
const permissionsRoute = require("./routes/accounts/permissionsRouter");
const authRoute = require("./routes/authRouter");
const paymentsRoute = require("./routes/payments/paymentsRouter");
const ordersRoute = require("./routes/payments/ordersRouter");
const chatRoute = require("./routes/chats/chatRouter");
const chatUploadRoute = require("./routes/chats/chatUploadRouter");
const notificationsRoute = require("./routes/notifications/notificationsRouter");
const couponsRoute = require("./routes/coupons/couponsRouter");
const businessHoursRoute = require("./routes/settings/businessHoursRouter");
const timeSlotsRoute = require("./routes/settings/timeSlotsRouter");
const kitchenRoute = require("./routes/kitchen/kitchenRouter");
// view engine setup
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'ejs');

// ---- CORS SETUP ----
const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((url) => url.trim());

console.log("✅ Allowed origins:", allowedOrigins);

app.use(
  cors({
    origin: function (origin, callback) {
      // Cho phép Postman (origin = undefined) và các origin hợp lệ
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        console.error("❌ Blocked by CORS:", origin);
        callback(new Error("Not allowed by CORS"));
      }
    },
    credentials: true,
  })
);

app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

// Connect to MongoDB (use MONGO_URL from env if available)
const mongoUrl =
  process.env.MONGO_URL || "mongodb://localhost:27017/DoAnCN";
mongoose
  .connect(mongoUrl)
  .then(async () => {
    console.log("✅ MongoDB connected");
    
    // Initialize business hours nếu chưa có
    const businessHoursService = require("./services/settings/businessHoursService");
    await businessHoursService.initializeDefaults();
    
    // Initialize time slots nếu chưa có
    const timeSlotService = require("./services/settings/timeSlotService");
    await timeSlotService.initializeDefaults();
    
    // Khởi động cronjob để tự động hủy đơn Pending
    startOrderCleanupJob();
  })
  .catch((err) => {
    console.error("❌ MongoDB connection error:", err);
    // don't exit here to allow app to load for dev purposes; optional: process.exit(1);
  });

mongoose.connection.on("error", (err) => {
  console.error("❌ MongoDB connection lost:", err);
});

mongoose.connection.on("disconnected", () => {
  console.warn("⚠️ MongoDB disconnected. Trying to reconnect...");
});

/* Api Auth & Account */
app.use("/auth", authRoute);
app.use("/users", usersRoute);
app.use("/permissions", permissionsRoute);

// Catalogs
app.use("/categories", categoriesRoute);
app.use("/products", productsRoute);
app.use("/reviews", reviewRoute);
app.use("/banners", bannersRoute);
app.use("/favorites", favoritesRoute);
app.use("/menus", menusRoute);

// Payments
app.use("/payments", paymentsRoute);
app.use("/orders", ordersRoute);

// Chat
app.use("/chat", chatRoute);
app.use("/api/chats", chatUploadRoute);

// Notifications
app.use("/notifications", notificationsRoute);

// Coupons
app.use("/coupons", couponsRoute);

// Settings
app.use("/business-hours", businessHoursRoute);
app.use("/time-slots", timeSlotsRoute);

// Kitchen
app.use("/kitchen", kitchenRoute);

// ===== CRONJOB: Tự động hủy đơn Pending =====
function startOrderCleanupJob() {
  const orderService = require("./services/payments/orderService");
  
  console.log("🕐 Starting order cleanup job (runs every 5 minutes)");
  
  // Chạy ngay lần đầu
  orderService.cancelExpiredOrders();
  
  // Chạy mỗi 5 phút
  setInterval(async () => {
    console.log("🕐 Running order cleanup job...");
    await orderService.cancelExpiredOrders();
  }, 5 * 60 * 1000); // 5 phút
}

// catch 404 and forward to error handler
app.use(function(req, res, next) {
  next(createError(404));
});

// error handler (API mode - JSON only)
app.use(function (err, req, res, next) {
  console.error(err.stack); // log lỗi ra console cho dễ debug
  res.status(err.status || 500).json({
    status: err.status || 500,
    message: err.message || 'Internal Server Error',
    stack: req.app.get('env') === 'development' ? err.stack : undefined,
  });
});


module.exports = app;
