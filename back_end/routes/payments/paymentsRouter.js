const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const https = require('https');
const QRCode = require('qrcode');
const Order = require("../../schemas/payments/order.model");
const User = require("../../schemas/accounts/user.model");
const { Response } = require("../../utils/responseHandler");
const { sendMail } = require("../../services/emailService");
const { uploadQRCode } = require("../../services/cloudinaryService");
const notificationService = require("../../services/notifications/notificationService");

// ===== MOMO CONFIG (Test Environment) =====
const accessKey = 'F8BBA842ECF85';
const secretKey = 'K951B6PE1waDMi640xX08PD3vg6EkVlz';
const partnerCode = 'MOMO';
const requestType = "payWithMethod";
const autoCapture = true;
const lang = 'vi';
const hostname = 'test-payment.momo.vn';
const momoEndpoint = '/v2/gateway/api/create';

// ===== URL THỰC TẾ =====
const FRONTEND_BASE_URL = process.env.FRONTEND_URL || 'http://localhost:3000';
const BACKEND_BASE_URL = process.env.BACKEND_URL || 'https://lizabeth-unblended-brightly.ngrok-free.dev';
const MOBILE_DEEP_LINK = 'hutechfood://payment'; // Deep link cho Flutter app

// POST /payments/momo - Tạo link thanh toán MoMo
router.post('/momo', async (req, res) => {
  try {
    const { orderId, amount } = req.body;
    
    if (!orderId || !amount) {
      return Response(res, 400, false, { message: 'Thiếu orderId hoặc amount' });
    }

    // Kiểm tra order tồn tại
    const order = await Order.findById(orderId);
    if (!order) {
      return Response(res, 404, false, { message: 'Không tìm thấy đơn hàng' });
    }

    if (order.paymentStatus === 'Paid') {
      return Response(res, 400, false, { message: 'Đơn hàng đã được thanh toán' });
    }

    // Tạo orderId & requestId unique cho MoMo
    const momoOrderId = partnerCode + new Date().getTime();
    const requestId = momoOrderId;
    const extraData = orderId; // Truyền orderId MongoDB qua extraData
    const orderInfo = `Thanh toán đơn hàng ${order.orderCode}`;

    // URL redirect sau khi thanh toán thành công (dùng deep link cho mobile app)
    const redirectUrl = `${MOBILE_DEEP_LINK}?orderId=${orderId}&status=success`;
    
    // URL IPN (server-to-server - MoMo gọi backend)
    const ipnUrl = `${BACKEND_BASE_URL}/payments/momo/ipn`;

    console.log('🔗 Redirect URL:', redirectUrl);
    console.log('🔗 IPN URL:', ipnUrl);

    // Tạo raw signature
    const rawSignature = `accessKey=${accessKey}&amount=${amount}&extraData=${extraData}&ipnUrl=${ipnUrl}&orderId=${momoOrderId}&orderInfo=${orderInfo}&partnerCode=${partnerCode}&redirectUrl=${redirectUrl}&requestId=${requestId}&requestType=${requestType}`;

    // Tạo signature
    const signature = crypto.createHmac('sha256', secretKey)
      .update(rawSignature)
      .digest('hex');

    console.log('🔐 Signature:', signature);

    // Body gửi MoMo
    const requestBody = JSON.stringify({
      partnerCode,
      partnerName: "HUTECH FOOD",
      storeId: "HUTECHFoodStore",
      requestId,
      amount: amount.toString(),
      orderId: momoOrderId,
      orderInfo,
      redirectUrl,
      ipnUrl,
      lang,
      requestType,
      autoCapture,
      extraData,
      orderGroupId: '',
      signature
    });

    // Options gửi request tới MoMo
    const options = {
      hostname,
      port: 443,
      path: momoEndpoint,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(requestBody)
      }
    };

    // Gửi request tới MoMo
    const momoReq = https.request(options, (momoRes) => {
      let body = '';
      momoRes.on('data', (chunk) => { body += chunk; });
      momoRes.on('end', async () => {
        try {
          const responseData = JSON.parse(body);
          console.log('✅ MoMo Response:', responseData);
          
          if (responseData.resultCode === 0) {
            // Lưu thông tin MoMo vào order
            order.momoTransaction = {
              orderId: momoOrderId,
              requestId: requestId,
            };
            await order.save();

            return Response(res, 200, true, { 
              payUrl: responseData.payUrl,
              orderId: responseData.orderId,
              message: 'Tạo link thanh toán thành công'
            });
          } else {
            console.error('❌ MoMo tạo payment thất bại:', responseData);
            return Response(res, 500, false, { 
              message: responseData.message || 'Tạo link MoMo thất bại' 
            });
          }
        } catch (err) {
          console.error('❌ Parse MoMo response error:', err);
          return Response(res, 500, false, { message: 'Lỗi xử lý response MoMo' });
        }
      });
    });

    momoReq.on('error', (e) => {
      console.error('❌ MoMo request error:', e);
      return Response(res, 500, false, { message: `Lỗi kết nối MoMo: ${e.message}` });
    });

    momoReq.write(requestBody);
    momoReq.end();

  } catch (error) {
    console.error('❌ POST /payments/momo error:', error);
    return Response(res, 500, false, { message: error.message });
  }
});

// POST /payments/momo/ipn - NHẬN IPN TỪ MOMO
router.post('/momo/ipn', async (req, res) => {
  try {
    const data = req.body;
    console.log('📨 [IPN] MoMo notification:', data);

    // VERIFY SIGNATURE
    const rawSignature = `accessKey=${accessKey}&amount=${data.amount}&extraData=${data.extraData}&message=${data.message}&orderId=${data.orderId}&orderInfo=${data.orderInfo}&orderType=${data.orderType}&partnerCode=${data.partnerCode}&payType=${data.payType}&requestId=${data.requestId}&responseTime=${data.responseTime}&resultCode=${data.resultCode}&transId=${data.transId}`;
    
    const expectedSignature = crypto.createHmac('sha256', secretKey)
      .update(rawSignature)
      .digest('hex');

    if (expectedSignature !== data.signature) {
      console.error('❌ [IPN] Signature KHÔNG hợp lệ!');
      return res.status(400).send('Invalid signature');
    }

    // THANH TOÁN THÀNH CÔNG
    if (parseInt(data.resultCode) === 0) {
      const orderId = data.extraData;

      console.log('💰 [IPN] Cập nhật trạng thái cho order:', orderId);

      const order = await Order.findById(orderId);
      if (order && order.paymentStatus !== 'Paid') {
        // Cập nhật payment status
        order.paymentStatus = 'Paid';
        order.paidAt = new Date();
        
        // Cập nhật order status
        if (order.orderStatus === 'Pending') {
          order.orderStatus = 'Confirmed';
        }
        
        // Lưu thông tin MoMo transaction
        order.momoTransaction = {
          ...order.momoTransaction,
          transId: data.transId,
          resultCode: data.resultCode,
          message: data.message,
          payType: data.payType,
        };
        
        // Thêm log
        order.statusLog.push({ 
          status: 'Paid', 
          time: new Date(),
          note: `Thanh toán MoMo thành công - TransID: ${data.transId}`
        });
        
        await order.save();
        console.log('✅ [IPN] Order cập nhật PAID:', orderId);
        console.log('🔍 [IPN] DEBUG - order.pointsUsed:', order.pointsUsed);

        // ===== TRỪ ĐIỂM LOYALTY KHI THANH TOÁN THÀNH CÔNG =====
        if (order.pointsUsed && order.pointsUsed > 0) {
          try {
            const User = require('../../schemas/accounts/user.model');
            const user = await User.findById(order.userId._id || order.userId);
            
            if (user) {
              const oldPoints = user.loyaltyPoints || 0;
              user.loyaltyPoints = Math.max(0, oldPoints - order.pointsUsed);
              
              // Update points history - change pending_use to use
              const pendingEntry = user.pointsHistory.find(
                h => h.type === 'pending_use' && h.points === -order.pointsUsed && !h.orderId
              );
              if (pendingEntry) {
                pendingEntry.type = 'use';
                pendingEntry.orderId = order._id;
              } else {
                // Add new entry if not found
                user.pointsHistory.push({
                  type: 'use',
                  points: -order.pointsUsed,
                  orderId: order._id,
                  description: `Sử dụng điểm cho đơn ${order.orderCode}`,
                  date: new Date()
                });
              }
              
              await user.save();
              console.log(`💰 [IPN] Đã trừ ${order.pointsUsed} điểm. Còn lại: ${user.loyaltyPoints}`);
              
              // ===== GỬI THÔNG BÁO TRỪ ĐIỂM =====
              try {
                const notificationService = require('../../services/notifications/notificationService');
                await notificationService.create({
                  userId: user._id,
                  title: '🎁 Điểm thưởng đã được sử dụng',
                  message: `Bạn đã sử dụng ${order.pointsUsed} điểm cho đơn hàng ${order.orderCode}. Điểm còn lại: ${user.loyaltyPoints} điểm`,
                  type: 'loyalty_points',
                  relatedData: {
                    orderId: order._id,
                    orderCode: order.orderCode,
                    pointsUsed: order.pointsUsed,
                    remainingPoints: user.loyaltyPoints
                  }
                });
                console.log(`📬 [IPN] Đã gửi thông báo trừ điểm cho user ${user._id}`);
              } catch (notifError) {
                console.error('❌ [IPN] Lỗi gửi thông báo:', notifError);
              }
            }
          } catch (pointsError) {
            console.error('❌ [IPN] Error deducting points:', pointsError);
            // Don't throw - payment still successful
          }
        }

        // ===== TẠO QR CODE VÀ GỬI EMAIL =====
        try {
          // Populate để lấy thông tin user và product (nếu chưa populate)
          if (!order.userId.email) {
            await order.populate('userId');
          }
          if (order.items.length > 0 && !order.items[0].productId.name) {
            await order.populate('items.productId');
          }

          console.log('🔄 Generating QR code for:', order.orderCode);

          // Tạo QR code từ orderCode (base64 data URL)
          const qrCodeDataUrl = await QRCode.toDataURL(order.orderCode, {
            width: 300,
            margin: 2,
            color: {
              dark: '#000000',
              light: '#FFFFFF'
            }
          });

          console.log('📱 QR Code generated, length:', qrCodeDataUrl.length);

          // Upload QR code lên Cloudinary
          console.log('☁️ Uploading QR code to Cloudinary...');
          const qrCodeUrl = await uploadQRCode(qrCodeDataUrl, order.orderCode);
          console.log('✅ QR Code uploaded to:', qrCodeUrl);

          // LƯU QR CODE URL VÀO ORDER
          order.qrCodeUrl = qrCodeUrl;
          await order.save();
          console.log('✅ QR code saved to order');

          // Chuẩn bị items để hiển thị trong email
          const emailItems = order.items.map(item => ({
            productName: item.productId?.productName || item.productName || 'Sản phẩm',
            quantity: item.quantity,
            price: item.price,
            subtotal: item.subtotal
          }));

          console.log('📧 Sending email to:', order.userId.email);
          console.log('📦 Order items:', emailItems);

          // Gửi email với QR code URL từ Cloudinary
          await sendMail(
            order.userId.email,
            'orderConfirmation',
            order.userId.fullName || 'Khách hàng',
            order.orderCode,
            qrCodeUrl, // Dùng Cloudinary URL thay vì data URL
            emailItems,
            order.totalAmount
          );

          console.log('✅ Email sent successfully to:', order.userId.email);
          
          // Gửi thông báo thanh toán thành công
          await notificationService.createPaymentNotification(
            order.userId._id,
            order.orderCode,
            order.totalAmount
          );
          console.log('📬 Payment notification sent to user:', order.userId._id);
          
        } catch (emailError) {
          console.error('❌ Error sending email:', emailError);
          // Không throw error để không làm gián đoạn IPN response
        }
      }

      console.log('🎉 [IPN] Hoàn tất cập nhật!');
      res.status(204).send();
      
    } else {
      console.log('❌ [IPN] Thanh toán thất bại:', data.message);
      
      // Cập nhật trạng thái failed
      const orderId = data.extraData;
      const order = await Order.findById(orderId);
      if (order) {
        order.paymentStatus = 'Failed';
        order.momoTransaction = {
          ...order.momoTransaction,
          resultCode: data.resultCode,
          message: data.message,
        };
        await order.save();
      }
      
      res.status(204).send();
    }

  } catch (error) {
    console.error('❌ [IPN] Lỗi xử lý:', error);
    res.status(500).send('Server error');
  }
});

// GET /payments/callback - Callback từ MoMo sau khi user thanh toán
router.get('/momo/callback', async (req, res) => {
  try {
    const { orderId, resultCode, message } = req.query;
    
    console.log('🔙 [Callback] MoMo redirect:', req.query);
    
    if (parseInt(resultCode) === 0) {
      // Thanh toán thành công - redirect về frontend
      res.redirect(`${FRONTEND_BASE_URL}/payment-success?orderId=${orderId}`);
    } else {
      // Thanh toán thất bại
      res.redirect(`${FRONTEND_BASE_URL}/payment-failed?message=${encodeURIComponent(message)}`);
    }
  } catch (error) {
    console.error('❌ [Callback] Error:', error);
    res.redirect(`${FRONTEND_BASE_URL}/payment-failed?message=Có lỗi xảy ra`);
  }
});

// POST /payments/resend-email/:orderId - Test resend email với QR code
router.post('/resend-email/:orderId', async (req, res) => {
  try {
    const { orderId } = req.params;
    
    const order = await Order.findById(orderId)
      .populate('userId')
      .populate('items.productId');
    
    if (!order) {
      return Response(res, 404, false, { message: 'Order not found' });
    }

    // Tạo QR code (base64 data URL)
    const qrCodeDataUrl = await QRCode.toDataURL(order.orderCode, {
      width: 300,
      margin: 2,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      }
    });

    // Upload QR code lên Cloudinary
    console.log('☁️ Uploading QR code to Cloudinary...');
    const qrCodeUrl = await uploadQRCode(qrCodeDataUrl, order.orderCode);
    console.log('✅ QR Code URL:', qrCodeUrl);

    // Chuẩn bị items
    const emailItems = order.items.map(item => ({
      productName: item.productId?.productName || item.productName || 'Sản phẩm',
      quantity: item.quantity,
      price: item.price,
      subtotal: item.subtotal
    }));

    // Gửi email với Cloudinary URL
    await sendMail(
      order.userId.email,
      'orderConfirmation',
      order.userId.fullName || 'Khách hàng',
      order.orderCode,
      qrCodeUrl, // Dùng Cloudinary URL
      emailItems,
      order.totalAmount
    );

    return Response(res, 200, true, { 
      message: 'Email sent successfully',
      email: order.userId.email,
      qrCodeUrl: qrCodeUrl
    });
  } catch (error) {
    console.error('Error resending email:', error);
    return Response(res, 500, false, { message: error.message });
  }
});

module.exports = router;