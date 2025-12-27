import 'dart:convert';
import 'dart:io';
import 'package:http/http.dart' as http;
import 'package:flutter_dotenv/flutter_dotenv.dart';

class CloudinaryService {
  static String get cloudName => dotenv.env['CLOUDINARY_CLOUD_NAME'] ?? 'dd9wiirxx';
  static String get apiUrl => dotenv.env['CLOUDINARY_API'] ?? 'https://api.cloudinary.com/v1_1';
  static String get uploadPresetBanner => dotenv.env['CLOUDINARY_UPLOAD_PRESET_BANNER'] ?? 'banner';
  static String get uploadPresetReviewImage => dotenv.env['CLOUDINARY_UPLOAD_PRESET_REVIEWIMAGE'] ?? 'reviewImage';
  static String get uploadPresetCategory => dotenv.env['CLOUDINARY_UPLOAD_PRESET_CATEGORY'] ?? 'category';
  static String get uploadPresetProduct => dotenv.env['CLOUDINARY_UPLOAD_PRESET_PRODUCT'] ?? 'product';
  static String get uploadPresetQrCode => dotenv.env['CLOUDINARY_UPLOAD_PRESET_QRCODE'] ?? 'qrCode';
  static String get uploadPresetChatImage => dotenv.env['CLOUDINARY_UPLOAD_PRESET_CHATIMAGE'] ?? 'chatImage';
  static String get uploadPresetUploadAvt => dotenv.env['CLOUDINARY_UPLOAD_PRESET_UPLOADAVT'] ?? 'uploadAVT';

  /// Upload ảnh lên Cloudinary với preset tùy chọn
  static Future<String?> uploadImage(File imageFile, {String? preset}) async {
    try {
      final url = Uri.parse('$apiUrl/$cloudName/image/upload');
      final request = http.MultipartRequest('POST', url);
      request.fields['upload_preset'] = preset ?? uploadPresetUploadAvt;
      request.files.add(await http.MultipartFile.fromPath('file', imageFile.path));
      final response = await request.send();
      if (response.statusCode == 200) {
        final responseData = await response.stream.toBytes();
        final responseString = String.fromCharCodes(responseData);
        final jsonMap = jsonDecode(responseString);
        return jsonMap['secure_url'];
      } else {
        print('Upload failed with status: ${response.statusCode}');
        return null;
      }
    } catch (e) {
      print('Error uploading image: $e');
      return null;
    }
  }

  /// Xóa ảnh từ Cloudinary (optional)
  static Future<bool> deleteImage(String publicId) async {
    try {
      // Note: Để xóa ảnh cần API key và secret
      // Nên làm qua backend để bảo mật
      print('Delete image: $publicId');
      return true;
    } catch (e) {
      print('Error deleting image: $e');
      return false;
    }
  }
}
