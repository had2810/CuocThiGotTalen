const { uploadChatImage } = require('../../services/cloudinaryService');
const { Response } = require('../../utils/responseHandler');

/**
 * Upload chat image (base64 or data url)
 * POST /api/chats/upload-image
 * Body: { image: <base64 or data url>, publicId?: string }
 */
const chatUploadController = {
  upload: async (req, res) => {
    try {
      const { image, publicId } = req.body;
      if (!image) {
        return Response(res, 400, false, { message: 'Missing image data' });
      }
      const url = await uploadChatImage(image, publicId || undefined);
      return Response(res, 200, true, { url });
    } catch (error) {
      return Response(res, 500, false, { message: error.message });
    }
  }
};

module.exports = chatUploadController;
