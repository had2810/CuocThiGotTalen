import { useState, useRef, useEffect } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { toast } from 'sonner';
import api from '@/lib/api';
import { 
  QrCode, 
  CheckCircle2, 
  Calendar, 
  Clock, 
  DollarSign, 
  User, 
  Package,
  Printer,
  RotateCcw,
  AlertCircle,
  Timer
} from 'lucide-react';

interface OrderData {
  orderCode: string;
  orderStatus: string;
  paymentMethod: string;
  paymentStatus: string;
  createdAt: string;
  paidAt?: string;
  deliveredAt?: string;
  totalAmount: number;
  pickupDate?: string;
  mealType?: string;
  userId?: {
    _id: string;
    fullName?: string;
    email?: string;
    phone?: string;
  };
  pickupSlot?: {
    _id: string;
    name: string;
    startTime: string;
    endTime: string;
  };
  items: Array<{
    productId?: { 
      _id: string;
      name?: string;
      image?: string;
      price?: number;
    };
    productName?: string;
    price?: number;
    quantity: number;
    subtotal?: number;
  }>;
}

const QRScanPage = () => {
  const [result, setResult] = useState('');
  const [loading, setLoading] = useState(false);
  const [orderData, setOrderData] = useState<OrderData | null>(null);
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);
  const processingRef = useRef(false);

  useEffect(() => {
    if (!scannerRef.current) {
      scannerRef.current = new Html5QrcodeScanner(
        'qr-reader',
        { 
          fps: 10, 
          qrbox: { width: 250, height: 250 },
          aspectRatio: 1.0,
        },
        false
      );

      scannerRef.current.render(
        async (decodedText) => {
          if (processingRef.current) return;
          processingRef.current = true;
          setResult(decodedText);
          await handleScanSuccess(decodedText);
          scannerRef.current?.clear();
          processingRef.current = false;
        },
        (_error) => {
          // Silent error - normal behavior
        }
      );
    }

    return () => {
      scannerRef.current?.clear().catch(() => {});
      scannerRef.current = null;
    };
  }, []);

  const handleScanSuccess = async (decodedText: string) => {
    setLoading(true);
    try {
      console.log('🔍 Raw QR decoded text:', decodedText);
      
      // Parse orderCode from QR (could be plain text or JSON)
      let orderCode = decodedText.trim();
      
      // If QR contains JSON, parse it
      if (decodedText.startsWith('{')) {
        try {
          const parsed = JSON.parse(decodedText);
          orderCode = parsed.orderCode || parsed.code || decodedText;
          console.log('📦 Parsed JSON QR, orderCode:', orderCode);
        } catch (e) {
          console.log('⚠️ Failed to parse QR as JSON, using raw text');
        }
      }
      
      console.log('📤 Sending to API - orderCode:', orderCode);
      
      const res = await api.post('/orders/scan-qr', { orderCode });
      
      console.log('✅ Scan response:', res.data);
      
      if (res.data.success) {
        setOrderData(res.data.data.order);
        
        // Show success with order details
        const order = res.data.data.order;
        const pickupInfo = order.pickupSlot 
          ? `${order.pickupSlot.name} (${order.pickupSlot.startTime} - ${order.pickupSlot.endTime})` 
          : '';
        
        toast.success(
          `✅ Giao hàng thành công!\n` +
          `Mã: ${order.orderCode}\n` +
          `${pickupInfo ? `Khung giờ: ${pickupInfo}\n` : ''}` +
          `Đã tích điểm cho khách hàng`,
          { duration: 5000 }
        );
      } else {
        toast.error(res.data.message || 'Lỗi xác nhận đơn hàng');
      }
    } catch (err: any) {
      console.error('❌ Scan error:', err);
      console.error('❌ Error response:', err.response?.data);
      const errorMsg = err.response?.data?.message || err.message || 'Lỗi kết nối API';
      
      // Phân loại lỗi để hiển thị icon phù hợp
      if (errorMsg.includes('Chưa đến ngày nhận đồ')) {
        toast.error(`📅 ${errorMsg}`, { duration: 8000 });
      } else if (errorMsg.includes('Chưa đến giờ nhận đồ')) {
        toast.error(`⏰ ${errorMsg}`, { duration: 8000 });
      } else if (errorMsg.includes('Đã hết giờ nhận đồ')) {
        toast.error(`⌛ ${errorMsg}`, { duration: 8000 });
      } else if (errorMsg.includes('Chưa thanh toán')) {
        toast.error(`💳 ${errorMsg}`, { duration: 8000 });
      } else if (errorMsg.includes('đã được nhận rồi')) {
        toast.warning(`✅ ${errorMsg}`, { duration: 8000 });
      } else {
        toast.error(`❌ ${errorMsg}`, { duration: 6000 });
      }
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    if (!orderData) return;
    const win = window.open('', '_blank');
    if (!win) {
      toast.error('Không thể mở cửa sổ in. Vui lòng tắt chặn popup!');
      return;
    }
    // Lấy thông tin đơn hàng
    const orderCode = orderData.orderCode || '';
    const status = orderData.orderStatus === 'Delivered' ? 'Đã giao' : (orderData.orderStatus || '');
    const paymentMethod = orderData.paymentMethod || '';
    const createdAt = orderData.createdAt ? new Date(orderData.createdAt).toLocaleString('vi-VN') : '';
    const paidAt = orderData.paidAt ? new Date(orderData.paidAt).toLocaleString('vi-VN') : '';
    const deliveredAt = orderData.deliveredAt ? new Date(orderData.deliveredAt).toLocaleString('vi-VN') : '';
    const totalAmount = orderData.totalAmount ? orderData.totalAmount.toLocaleString('vi-VN') : '0';
    const items = orderData.items || [];
    
    // Thông tin pickup
    const pickupDate = orderData.pickupDate ? new Date(orderData.pickupDate).toLocaleDateString('vi-VN') : '';
    const pickupTime = orderData.pickupSlot ? `${orderData.pickupSlot.startTime} - ${orderData.pickupSlot.endTime}` : '';
    const mealType = orderData.mealType === 'breakfast' ? 'Bữa sáng' : orderData.mealType === 'lunch' ? 'Bữa trưa' : '';
    
    // Thông tin khách hàng
    const customerName = orderData.userId?.fullName || '';
    const customerPhone = orderData.userId?.phone || '';

    win.document.write(`
      <html>
        <head>
          <title>Phiếu giao hàng - ${orderCode}</title>
          <style>
            body {
              font-family: 'Segoe UI', Arial, sans-serif;
              background: #f8f9fa;
              padding: 0;
              margin: 0;
            }
            .invoice-container {
              max-width: 420px;
              margin: 40px auto;
              background: #fff;
              border-radius: 18px;
              box-shadow: 0 6px 24px rgba(0,0,0,0.12);
              border: 1px solid #eee;
              padding: 32px 28px 24px 28px;
            }
            .logo {
              display: block;
              margin: 0 auto 18px auto;
              width: 64px;
              height: 64px;
              border-radius: 12px;
              object-fit: contain;
            }
            .title {
              color: #d4380d;
              text-align: center;
              font-size: 2rem;
              font-weight: bold;
              margin-bottom: 18px;
              letter-spacing: 1px;
            }
            .info-table {
              width: 100%;
              margin-bottom: 18px;
              border-collapse: collapse;
            }
            .info-table td {
              padding: 6px 0;
              font-size: 1rem;
            }
            .label {
              color: #888;
              font-weight: 500;
              width: 120px;
            }
            .value {
              color: #222;
              font-weight: 500;
            }
            .status {
              color: #52c41a;
              font-weight: bold;
              font-size: 1.1em;
            }
            .product-section {
              margin-top: 18px;
            }
            .product-list {
              border-radius: 10px;
              border: 1px solid #eee;
              background: #fafafa;
              padding: 12px 10px;
              margin-bottom: 12px;
            }
            .product-item {
              display: flex;
              justify-content: space-between;
              align-items: center;
              padding: 7px 0;
              border-bottom: 1px dashed #e0e0e0;
              font-size: 1rem;
            }
            .product-item:last-child {
              border-bottom: none;
            }
            .product-name {
              font-weight: 500;
              color: #333;
            }
            .product-qty {
              color: #888;
              margin-left: 8px;
              font-size: 0.95em;
            }
            .product-price {
              color: #d4380d;
              font-weight: bold;
              font-size: 1em;
            }
            .total {
              color: #d4380d;
              font-size: 1.4em;
              font-weight: bold;
              text-align: right;
              margin-top: 18px;
              letter-spacing: 1px;
            }
            .footer {
              text-align: center;
              color: #aaa;
              font-size: 0.95em;
              margin-top: 24px;
            }
          </style>
        </head>
        <body>
          <div class="invoice-container">
            <!-- Logo nếu có -->
            <!--<img src="https://i.imgur.com/your-logo.png" class="logo" alt="Logo" />-->
            <div class="title">PHIẾU GIAO HÀNG</div>
            <table class="info-table">
              <tr><td class="label">Mã đơn:</td><td class="value">${orderCode}</td></tr>
              ${customerName ? `<tr><td class="label">Khách hàng:</td><td class="value">${customerName}</td></tr>` : ''}
              ${customerPhone ? `<tr><td class="label">SĐT:</td><td class="value">${customerPhone}</td></tr>` : ''}
              <tr><td class="label">Trạng thái:</td><td class="status">${status}</td></tr>
              <tr><td class="label">Thanh toán:</td><td class="value">${paymentMethod}</td></tr>
              ${mealType ? `<tr><td class="label">Loại bữa:</td><td class="value">${mealType}</td></tr>` : ''}
              ${pickupDate ? `<tr><td class="label">Ngày nhận:</td><td class="value">${pickupDate}</td></tr>` : ''}
              ${pickupTime ? `<tr><td class="label">Giờ nhận:</td><td class="value">${pickupTime}</td></tr>` : ''}
              <tr><td class="label">Ngày đặt:</td><td class="value">${createdAt}</td></tr>
              ${paidAt ? `<tr><td class="label">Đã thanh toán:</td><td class="value">${paidAt}</td></tr>` : ''}
              ${deliveredAt ? `<tr><td class="label">Đã giao hàng:</td><td class="value">${deliveredAt}</td></tr>` : ''}
            </table>
            <div class="product-section">
              <div class="label" style="margin-bottom:8px;">Sản phẩm:</div>
              <div class="product-list">
                ${items.map(item => {
                  const name = item.productName || (item.productId && item.productId.name) || 'Sản phẩm';
                  const price = item.price || 0;
                  const subtotal = item.subtotal || (price * item.quantity);
                  return `<div class="product-item">
                    <span><span class="product-name">${name}</span> <span class="product-qty">${price.toLocaleString('vi-VN')}đ x ${item.quantity}</span></span>
                    <span class="product-price">${subtotal.toLocaleString('vi-VN')}đ</span>
                  </div>`;
                }).join('')}
              </div>
              <div class="total">Tổng cộng: ${totalAmount}đ</div>
            </div>
            <div class="footer">Cảm ơn quý khách đã sử dụng dịch vụ!</div>
          </div>
          <script>window.print();</script>
        </body>
      </html>
    `);
    win.document.close();
  };

  const restartScan = () => {
    setResult('');
    setOrderData(null);
    processingRef.current = false;
    window.location.reload();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-orange-100 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-orange-500 rounded-full mb-4 shadow-lg">
            <QrCode className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Quét QR Nhận Đồ</h1>
          <p className="text-gray-600">Quét mã QR trên đơn hàng để xác nhận giao đồ</p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Scanner Section */}
          <div className="bg-white rounded-2xl shadow-xl p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                <QrCode className="w-6 h-6 text-orange-600" />
              </div>
              <h2 className="text-xl font-semibold text-gray-800">Camera Quét</h2>
            </div>
            
            {/* QR Scanner */}
            <div id="qr-reader" className="w-full rounded-xl overflow-hidden border-2 border-gray-200 mb-4"></div>

            {/* Loading */}
            {loading && (
              <div className="text-center py-6">
                <div className="inline-flex items-center gap-3 bg-blue-50 px-6 py-3 rounded-full">
                  <div className="animate-spin rounded-full h-5 w-5 border-2 border-blue-600 border-t-transparent"></div>
                  <span className="text-blue-700 font-medium">Đang xử lý...</span>
                </div>
              </div>
            )}

            {/* Scanned QR Info */}
            {result && !orderData && !loading && (
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border-2 border-blue-200 rounded-xl p-4">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-blue-900 mb-1">Mã QR đã quét:</p>
                    <p className="font-mono text-sm text-blue-700 break-all bg-white px-3 py-2 rounded-lg border border-blue-200">
                      {result}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Order Info Section */}
          <div className="bg-white rounded-2xl shadow-xl p-6">
            {!orderData ? (
              <div className="flex flex-col items-center justify-center h-full text-center py-12">
                <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                  <Package className="w-12 h-12 text-gray-400" />
                </div>
                <h3 className="text-lg font-semibold text-gray-700 mb-2">Chưa có đơn hàng</h3>
                <p className="text-gray-500 text-sm">Quét mã QR để xem thông tin đơn hàng</p>
              </div>
            ) : (
              <div>
                {/* Success Header */}
                <div className="flex items-center gap-3 mb-6 pb-4 border-b-2 border-green-100">
                  <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                    <CheckCircle2 className="w-7 h-7 text-green-600" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-gray-800">Giao Hàng Thành Công!</h2>
                    <p className="text-sm text-gray-500">Đơn hàng đã được xác nhận</p>
                  </div>
                </div>

                {/* Order Details */}
                <div className="space-y-4 mb-6">
                  {/* Order Code */}
                  <div className="flex items-center gap-3 bg-orange-50 p-3 rounded-lg">
                    <QrCode className="w-5 h-5 text-orange-600 flex-shrink-0" />
                    <div className="flex-1">
                      <p className="text-xs text-gray-600">Mã đơn hàng</p>
                      <p className="font-bold text-gray-800">{orderData.orderCode}</p>
                    </div>
                  </div>

                  {/* Customer Info */}
                  {orderData.userId && (
                    <div className="flex items-center gap-3 bg-blue-50 p-3 rounded-lg">
                      <User className="w-5 h-5 text-blue-600 flex-shrink-0" />
                      <div className="flex-1">
                        <p className="text-xs text-gray-600">Khách hàng</p>
                        <p className="font-semibold text-gray-800">{orderData.userId.fullName}</p>
                        {orderData.userId.phone && (
                          <p className="text-sm text-gray-600">{orderData.userId.phone}</p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Pickup Info */}
                  {orderData.pickupDate && (
                    <div className="flex items-center gap-3 bg-purple-50 p-3 rounded-lg">
                      <Calendar className="w-5 h-5 text-purple-600 flex-shrink-0" />
                      <div className="flex-1">
                        <p className="text-xs text-gray-600">Ngày nhận</p>
                        <p className="font-semibold text-gray-800">
                          {new Date(orderData.pickupDate).toLocaleDateString('vi-VN')}
                        </p>
                        {orderData.mealType && (
                          <p className="text-sm text-gray-600">
                            {orderData.mealType === 'breakfast' ? '🌅 Bữa sáng' : '🍱 Bữa trưa'}
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Pickup Time */}
                  {orderData.pickupSlot && (
                    <div className="flex items-center gap-3 bg-indigo-50 p-3 rounded-lg">
                      <Clock className="w-5 h-5 text-indigo-600 flex-shrink-0" />
                      <div className="flex-1">
                        <p className="text-xs text-gray-600">Khung giờ nhận</p>
                        <p className="font-semibold text-gray-800">{orderData.pickupSlot.name}</p>
                        <p className="text-sm text-gray-600">
                          {orderData.pickupSlot.startTime} - {orderData.pickupSlot.endTime}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Payment Info */}
                  <div className="flex items-center gap-3 bg-green-50 p-3 rounded-lg">
                    <DollarSign className="w-5 h-5 text-green-600 flex-shrink-0" />
                    <div className="flex-1">
                      <p className="text-xs text-gray-600">Thanh toán</p>
                      <p className="font-semibold text-gray-800">{orderData.paymentMethod}</p>
                      <p className="text-lg font-bold text-green-600">
                        {orderData.totalAmount.toLocaleString('vi-VN')}đ
                      </p>
                    </div>
                  </div>

                  {/* Items */}
                  {orderData.items && orderData.items.length > 0 && (
                    <div className="bg-gray-50 p-4 rounded-lg">
                      <div className="flex items-center gap-2 mb-3">
                        <Package className="w-4 h-4 text-gray-600" />
                        <p className="text-sm font-semibold text-gray-700">
                          Sản phẩm ({orderData.items.length})
                        </p>
                      </div>
                      <div className="space-y-2">
                        {orderData.items.map((item, idx) => {
                          const name = item.productName || item.productId?.name || 'Sản phẩm';
                          const price = item.price || 0;
                          const subtotal = item.subtotal || (price * item.quantity);
                          return (
                            <div key={idx} className="flex justify-between text-sm bg-white p-2 rounded">
                              <span className="text-gray-700">
                                {name} <span className="text-gray-500">x{item.quantity}</span>
                              </span>
                              <span className="font-semibold text-gray-800">
                                {subtotal.toLocaleString('vi-VN')}đ
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Delivered Time */}
                  {orderData.deliveredAt && (
                    <div className="flex items-center gap-3 bg-emerald-50 p-3 rounded-lg border border-emerald-200">
                      <Timer className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                      <div className="flex-1">
                        <p className="text-xs text-gray-600">Thời gian giao</p>
                        <p className="font-semibold text-gray-800">
                          {new Date(orderData.deliveredAt).toLocaleString('vi-VN')}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="space-y-3">
                  <button
                    onClick={handlePrint}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl transition-colors flex items-center justify-center gap-2 shadow-lg hover:shadow-xl"
                  >
                    <Printer className="w-5 h-5" />
                    In Phiếu Giao Hàng
                  </button>
                  <button
                    onClick={restartScan}
                    className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-3 rounded-xl transition-colors flex items-center justify-center gap-2"
                  >
                    <RotateCcw className="w-5 h-5" />
                    Quét Đơn Khác
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default QRScanPage;