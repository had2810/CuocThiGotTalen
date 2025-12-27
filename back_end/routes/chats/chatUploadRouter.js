const express = require('express');
const router = express.Router();
const chatUploadController = require('../../controllers/chats/chatUploadController');

// POST /api/chats/upload-image
router.post('/upload-image', chatUploadController.upload);

module.exports = router;
