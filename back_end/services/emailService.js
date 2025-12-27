const nodemailer = require("nodemailer");
const dotenv = require("dotenv");
dotenv.config();

const port = process.env.SMTP_PORT ? Number(process.env.SMTP_PORT) : 465;
const secure = typeof process.env.SMTP_SECURE !== "undefined"
  ? process.env.SMTP_SECURE === "true"
  : port === 465;

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "smtp.gmail.com",
  port,
  secure,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

const commonStyles = {
  container: `max-width:600px;margin:0 auto;background:#ffffff;border-radius:16px;border:1px solid #e0e0e0;padding:40px 24px;font-family:'Inter','Segoe UI',sans-serif;box-shadow:0 4px 12px rgba(0,0,0,0.05);color:#333333`,
  logo: `text-align:center;margin-bottom:32px`,
  logoWrapper: `display:inline-block;padding:12px 24px;border-radius:12px;background-color:#fff5ed`,
  logoText: `font-size:32px;font-weight:800;color:#ff6603`,
  heading: `color:#333333;margin-bottom:16px;font-size:24px;text-align:center`,
  text: `color:#555555;font-size:16px;line-height:1.6;margin-bottom:16px`,
  button: `display:inline-block;padding:12px 28px;background-color:#ff6603;color:#ffffff;border-radius:8px;text-decoration:none;font-weight:600;font-size:15px;box-shadow:0 4px 6px rgba(255,102,3,0.3)`,
  footer: `margin-top:40px;padding-top:20px;border-top:1px solid #eaeaea;font-size:13px;color:#888888;text-align:center`,
};

const templates = {
  registration: (name) => ({
    subject:
      "🍔 Chào mừng bạn đến với HUTECH FOOD APP – Đặt đồ ăn căn tin dễ dàng!",
    html: `
      <div style="${commonStyles.container}">
        <div style="${commonStyles.logo}">
          <div style="${commonStyles.logoWrapper}">
            <span style="${commonStyles.logoText}">🍕 HUTECH <span style="color:#ff9843">FOOD</span></span>
          </div>
        </div>

        <div style="text-align:center;margin-bottom:24px">
          <img src="https://cdn-icons-png.flaticon.com/512/3075/3075977.png" alt="Welcome" style="width:120px;height:120px">
        </div>

        <h2 style="${commonStyles.heading}">Xin chào ${name}!</h2>

        <p style="${commonStyles.text}">
          Cảm ơn bạn đã đăng ký tài khoản tại <b>HUTECH FOOD APP</b> – ứng dụng đặt đồ ăn căn tin dành cho sinh viên HUTECH, tiện lợi và nhanh chóng.
        </p>

        <div style="background-color:#fff5ed;border-radius:12px;padding:20px;margin-top:24px">
          <ul style="color:#555555;font-size:15px;line-height:1.5;margin:0;padding-left:24px">
            <li style="margin-bottom:8px">🍜 Đặt món ăn nhanh chóng, không cần xếp hàng</li>
            <li style="margin-bottom:8px">⏰ Hẹn giờ nhận món, tiết kiệm thời gian</li>
            <li style="margin-bottom:8px">💰 Theo dõi đơn hàng và chi tiêu của bạn</li>
            <li>🎁 Nhận ưu đãi và khuyến mãi đặc biệt cho sinh viên</li>
          </ul>
        </div>

        <div style="margin:32px 0;text-align:center">
          <a href="#" style="${commonStyles.button}">
            Khám phá thực đơn ngay
          </a>
        </div>

        <div style="${commonStyles.footer}">
          <div>© 2025 HUTECH FOOD APP. Tất cả các quyền được bảo lưu.</div>
          <div style="margin-top:8px">
            <a href="#" style="color:#ff6603;text-decoration:none;margin-right:12px">Chính sách bảo mật</a>
            <a href="#" style="color:#ff6603;text-decoration:none">Liên hệ hỗ trợ</a>
          </div>
        </div>
      </div>
    `,
  }),

  forgotPassword: (name, otp) => ({
    subject: "🔐 Mã OTP đặt lại mật khẩu HUTECH FOOD APP",
    html: `
      <div style="${commonStyles.container}">
        <div style="${commonStyles.logo}">
          <div style="${commonStyles.logoWrapper}">
            <span style="${commonStyles.logoText}">🍕 HUTECH <span style="color:#ff9843">FOOD</span></span>
          </div>
        </div>

        <div style="text-align:center;margin-bottom:24px">
          <img src="https://cdn-icons-png.flaticon.com/512/6195/6195699.png" alt="Reset Password" style="width:100px;height:100px">
        </div>

        <h2 style="${commonStyles.heading}">Đặt lại mật khẩu</h2>

        <p style="${commonStyles.text}">Xin chào ${name || "Người dùng"},</p>

        <p style="${commonStyles.text}">
          Bạn đã yêu cầu đặt lại mật khẩu cho tài khoản HUTECH FOOD APP của bạn. Vui lòng sử dụng mã OTP dưới đây để thiết lập mật khẩu mới:
        </p>

        <div style="background: linear-gradient(135deg, #ff6603 0%, #ff9843 100%);border-radius:12px;padding:24px;margin:24px 0;text-align:center">
          <div style="color:#ffffff;font-size:14px;margin-bottom:8px;font-weight:500">MÃ OTP ĐẶT LẠI MẬT KHẨU</div>
          <div style="font-size:42px;font-weight:800;color:#ffffff;letter-spacing:8px;font-family:monospace">${otp}</div>
          <div style="color:#ffe8d6;font-size:13px;margin-top:12px">⏰ Mã có hiệu lực trong 10 phút</div>
        </div>

        <div style="background-color:#fff3cd;border-left:4px solid #ff6603;padding:16px;border-radius:8px;margin:24px 0">
          <p style="margin:0;color:#856404;font-size:14px;line-height:1.5">
            ⚠️ <b>Lưu ý bảo mật:</b> Không chia sẻ mã OTP này với bất kỳ ai. Nếu bạn không yêu cầu đặt lại mật khẩu, vui lòng bỏ qua email này.
          </p>
        </div>

        <p style="${commonStyles.text}">
          Nếu bạn không thực hiện yêu cầu này, vui lòng liên hệ hỗ trợ ngay lập tức.
        </p>

        <div style="${commonStyles.footer}">
          <div>© 2025 HUTECH FOOD APP. Tất cả các quyền được bảo lưu.</div>
          <div style="margin-top:8px">
            <a href="#" style="color:#ff6603;text-decoration:none;margin-right:12px">Chính sách bảo mật</a>
            <a href="#" style="color:#ff6603;text-decoration:none">Liên hệ hỗ trợ</a>
          </div>
        </div>
      </div>
    `,
  }),

  otpVerification: (name, otp) => ({
    subject: "🔐 Mã OTP xác thực tài khoản HUTECH FOOD APP",
    html: `
      <div style="${commonStyles.container}">
        <div style="${commonStyles.logo}">
          <div style="${commonStyles.logoWrapper}">
            <span style="${commonStyles.logoText}">🍕 HUTECH <span style="color:#ff9843">FOOD</span></span>
          </div>
        </div>

        <div style="text-align:center;margin-bottom:24px">
          <img src="https://cdn-icons-png.flaticon.com/512/2329/2329101.png" alt="OTP" style="width:100px;height:100px">
        </div>

        <h2 style="${commonStyles.heading}">Xác thực tài khoản</h2>

        <p style="${commonStyles.text}">Xin chào ${name},</p>

        <p style="${commonStyles.text}">
          Cảm ơn bạn đã đăng ký tài khoản tại <b>HUTECH FOOD APP</b>. Vui lòng sử dụng mã OTP dưới đây để kích hoạt tài khoản và bắt đầu đặt món ăn:
        </p>

        <div style="background: linear-gradient(135deg, #ff6603 0%, #ff9843 100%);border-radius:12px;padding:24px;margin:24px 0;text-align:center">
          <div style="color:#ffffff;font-size:14px;margin-bottom:8px;font-weight:500">MÃ OTP CỦA BẠN</div>
          <div style="font-size:42px;font-weight:800;color:#ffffff;letter-spacing:8px;font-family:monospace">${otp}</div>
          <div style="color:#ffe8d6;font-size:13px;margin-top:12px">⏰ Mã có hiệu lực trong 10 phút</div>
        </div>

        <div style="background-color:#fff3cd;border-left:4px solid #ff6603;padding:16px;border-radius:8px;margin:24px 0">
          <p style="margin:0;color:#856404;font-size:14px;line-height:1.5">
            ⚠️ <b>Lưu ý bảo mật:</b> Không chia sẻ mã OTP này với bất kỳ ai. HUTECH FOOD APP sẽ không bao giờ yêu cầu mã OTP qua điện thoại.
          </p>
        </div>

        <p style="${commonStyles.text}">
          Nếu bạn không thực hiện đăng ký này, vui lòng bỏ qua email này hoặc liên hệ hỗ trợ.
        </p>

        <div style="${commonStyles.footer}">
          <div>© 2025 HUTECH FOOD APP. Tất cả các quyền được bảo lưu.</div>
          <div style="margin-top:8px">
            <a href="#" style="color:#ff6603;text-decoration:none;margin-right:12px">Chính sách bảo mật</a>
            <a href="#" style="color:#ff6603;text-decoration:none">Liên hệ hỗ trợ</a>
          </div>
        </div>
      </div>
    `,
  }),

  orderConfirmation: (name, orderCode, qrCodeUrl, items, totalAmount) => ({
    subject: `🎉 Đơn hàng ${orderCode} đã thanh toán thành công - HUTECH FOOD`,
    html: `
      <div style="${commonStyles.container}">
        <div style="${commonStyles.logo}">
          <div style="${commonStyles.logoWrapper}">
            <span style="${commonStyles.logoText}">🍕 HUTECH <span style="color:#ff9843">FOOD</span></span>
          </div>
        </div>

        <div style="text-align:center;margin-bottom:24px">
          <img src="https://cdn-icons-png.flaticon.com/512/5290/5290058.png" alt="Success" style="width:100px;height:100px">
        </div>

        <h2 style="${commonStyles.heading}">Thanh toán thành công!</h2>

        <p style="${commonStyles.text}">Xin chào ${name},</p>

        <p style="${commonStyles.text}">
          Đơn hàng <b>${orderCode}</b> của bạn đã được thanh toán thành công qua MoMo. 
          Cảm ơn bạn đã tin tưởng sử dụng dịch vụ của HUTECH FOOD!
        </p>

        <!-- QR Code -->
        <div style="background: linear-gradient(135deg, #ff6603 0%, #ff9843 100%);border-radius:12px;padding:24px;margin:24px 0;text-align:center">
          <div style="color:#ffffff;font-size:14px;margin-bottom:12px;font-weight:600">MÃ QR ĐƠN HÀNG</div>
          <div style="background:#ffffff;padding:16px;border-radius:8px;display:inline-block">
            <img src="${qrCodeUrl}" alt="QR Code" style="width:200px;height:200px;display:block">
          </div>
          <div style="color:#ffe8d6;font-size:13px;margin-top:12px">Xuất trình mã này để nhận đơn hàng</div>
        </div>

        <!-- Order Details -->
        <div style="background-color:#f8f9fa;border-radius:12px;padding:20px;margin:24px 0">
          <h3 style="color:#333;font-size:18px;margin:0 0 16px 0">Chi tiết đơn hàng</h3>
          <table style="width:100%;border-collapse:collapse">
            <thead>
              <tr style="border-bottom:2px solid #dee2e6">
                <th style="text-align:left;padding:8px;color:#666;font-size:14px">Món ăn</th>
                <th style="text-align:center;padding:8px;color:#666;font-size:14px">SL</th>
                <th style="text-align:right;padding:8px;color:#666;font-size:14px">Giá</th>
              </tr>
            </thead>
            <tbody>
              ${items.map(item => `
                <tr style="border-bottom:1px solid #e9ecef">
                  <td style="padding:12px 8px;color:#333">${item.productName}</td>
                  <td style="padding:12px 8px;text-align:center;color:#666">${item.quantity}</td>
                  <td style="padding:12px 8px;text-align:right;color:#ff6603;font-weight:600">${item.subtotal.toLocaleString('vi-VN')}đ</td>
                </tr>
              `).join('')}
            </tbody>
            <tfoot>
              <tr style="border-top:2px solid #dee2e6">
                <td colspan="2" style="padding:12px 8px;font-weight:600;color:#333">Tổng cộng</td>
                <td style="padding:12px 8px;text-align:right;font-size:18px;font-weight:700;color:#ff6603">${totalAmount.toLocaleString('vi-VN')}đ</td>
              </tr>
            </tfoot>
          </table>
        </div>

        <div style="background-color:#d1f2eb;border-left:4px solid #00c853;padding:16px;border-radius:8px;margin:24px 0">
          <p style="margin:0;color:#00695c;font-size:14px;line-height:1.5">
            ✅ <b>Hướng dẫn nhận hàng:</b><br>
            1. Đến quầy HUTECH FOOD tại căn tin<br>
            2. Xuất trình mã QR này cho nhân viên<br>
            3. Nhận đơn hàng và thưởng thức!
          </p>
        </div>

        <div style="${commonStyles.footer}">
          <div>© 2025 HUTECH FOOD APP. Cảm ơn bạn đã đặt hàng!</div>
          <div style="margin-top:8px">
            <a href="#" style="color:#ff6603;text-decoration:none;margin-right:12px">Chính sách bảo mật</a>
            <a href="#" style="color:#ff6603;text-decoration:none">Liên hệ hỗ trợ</a>
          </div>
        </div>
      </div>
    `,
  }),
};

async function sendMail(to, templateName, ...args) {
  const { subject, html } = templates[templateName](...args);
  const mailOptions = {
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to,
    subject,
    html,
  };
  return transporter.sendMail(mailOptions);
}

module.exports = {
  sendMail,
  templates,
};
