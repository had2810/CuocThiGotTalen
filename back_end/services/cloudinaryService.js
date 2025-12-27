// Thêm vào file .env:
// CLOUDINARY_CLOUD_NAME=your_cloud_name
// CLOUDINARY_API_KEY=your_api_key
// CLOUDINARY_API_SECRET=your_api_secret
// CLOUDINARY_UPLOAD_PRESET_BANNER=banner
// ...
const cloudinary = require('cloudinary').v2;
const dotenv = require('dotenv');
dotenv.config();

// Cấu hình Cloudinary (nếu có API key)
if (process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
}

/**
 * Upload QR code (base64 data URL) lên Cloudinary
 * @param {string} base64Data - Data URL của QR code (data:image/png;base64,...)
 * @param {string} publicId - Public ID cho file (VD: qrcodes/ORD123)
 * @returns {Promise<string>} - URL của QR code trên Cloudinary
 */
async function uploadQRCode(base64Data, publicId) {
  try {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const uploadPreset = process.env.CLOUDINARY_UPLOAD_PRESET_QRCODE || 'qrCode'; // lấy đúng preset QR code
    // Sử dụng unsigned upload (không cần API key)
    const result = await cloudinary.uploader.unsigned_upload(base64Data, uploadPreset, {
      cloud_name: cloudName,
      folder: 'qrcode',
      public_id: publicId,
      resource_type: 'image',
    });
    console.log('✅ QR Code uploaded to Cloudinary:', result.secure_url);
    return result.secure_url;
  } catch (error) {
    console.error('❌ Error uploading QR to Cloudinary:', error);
    throw error;
  }
}

/**
 * Upload ảnh thường lên Cloudinary (dùng cho banner, sản phẩm, category)
 * @param {string} base64Data - Data URL của ảnh
 * @param {string} publicId - Public ID cho file (VD: banners/123, products/abc)
 * @returns {Promise<string>} - URL của ảnh trên Cloudinary
 */
async function uploadImage(base64Data, publicId) {
  try {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    // Ưu tiên dùng preset banner cho upload banner
    const uploadPreset = process.env.CLOUDINARY_UPLOAD_PRESET_BANNER || process.env.CLOUDINARY_UPLOAD_PRESET_IMAGE || 'banner';
    const result = await cloudinary.uploader.unsigned_upload(base64Data, uploadPreset, {
      cloud_name: cloudName,
      folder: publicId.split('/')[0],
      public_id: publicId,
      resource_type: 'image',
    });
    console.log('✅ Image uploaded to Cloudinary:', result.secure_url);
    return result.secure_url;
  } catch (error) {
    console.error('❌ Error uploading image to Cloudinary:', error);
    throw error;
  }
}

/**
 * Xóa QR code từ Cloudinary
 * @param {string} publicId - Public ID của file cần xóa
 */
async function deleteQRCode(publicId) {
  try {
    const result = await cloudinary.uploader.destroy(`qrcodes/${publicId}`);
    console.log('🗑️ QR Code deleted from Cloudinary:', publicId);
    return result;
  } catch (error) {
    console.error('❌ Error deleting QR from Cloudinary:', error);
    throw error;
  }
}

module.exports = {
  uploadQRCode,
  deleteQRCode,
  uploadImage,
};
