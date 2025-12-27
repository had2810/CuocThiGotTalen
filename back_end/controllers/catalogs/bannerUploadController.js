const { uploadImage } = require('../../services/cloudinaryService');
const { Response } = require('../../utils/responseHandler');

const bannerUploadController = {
  upload: async (req, res) => {
    try {
      if (!req.file) return Response(res, 400, false, { message: 'No file uploaded' });
      // Convert buffer to base64
      const base64Data = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;
      const url = await uploadImage(base64Data, `banners/${Date.now()}`);
      return Response(res, 200, true, { url });
    } catch (error) {
      return Response(res, 500, false, { message: error.message });
    }
  },
};

module.exports = bannerUploadController;
