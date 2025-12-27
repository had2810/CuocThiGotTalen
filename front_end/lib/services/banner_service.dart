import 'dart:convert';
import 'package:http/http.dart' as http;
import '../models/banner.dart' as app_banner;
import 'api_config.dart';

class BannerService {
  /// Lấy danh sách banners (chỉ lấy active banners)
  Future<List<app_banner.Banner>> getBanners({
    int page = 1,
    int limit = 20,
  }) async {
    try {
      final response = await http.get(
        Uri.parse('${ApiConfig.baseUrl}/banners?page=$page&limit=$limit&active=true'),
      );

      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        if (data['success'] == true) {
          List<dynamic> items = data['data']['items'];
          return items.map((item) => app_banner.Banner.fromJson(item)).toList();
        }
      }
      throw Exception('Failed to load banners');
    } catch (e) {
      print('Error getting banners: $e');
      throw Exception('Error: $e');
    }
  }

  /// Lấy chi tiết 1 banner
  Future<app_banner.Banner> getBannerById(String id) async {
    try {
      final response = await http.get(
        Uri.parse('${ApiConfig.baseUrl}/banners/$id'),
      );

      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        if (data['success'] == true) {
          return app_banner.Banner.fromJson(data['data']);
        }
      }
      throw Exception('Failed to load banner');
    } catch (e) {
      print('Error getting banner: $e');
      throw Exception('Error: $e');
    }
  }

  /// Tạo banner mới (Admin)
  Future<app_banner.Banner> createBanner({
    required String title,
    required String image,
    String? description,
    String? link,
    int order = 0,
  }) async {
    try {
      final response = await http.post(
        Uri.parse('${ApiConfig.baseUrl}/banners'),
        headers: ApiConfig.headers,
        body: json.encode({
          'title': title,
          'image': image,
          'description': description,
          'link': link,
          'order': order,
        }),
      );

      if (response.statusCode == 201) {
        final data = json.decode(response.body);
        if (data['success'] == true) {
          return app_banner.Banner.fromJson(data['data']);
        }
      }
      throw Exception('Failed to create banner');
    } catch (e) {
      print('Error creating banner: $e');
      throw Exception('Error: $e');
    }
  }

  /// Cập nhật banner (Admin)
  Future<app_banner.Banner> updateBanner(
    String id,
    Map<String, dynamic> updateData,
  ) async {
    try {
      final response = await http.put(
        Uri.parse('${ApiConfig.baseUrl}/banners/$id'),
        headers: ApiConfig.headers,
        body: json.encode(updateData),
      );

      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        if (data['success'] == true) {
          return app_banner.Banner.fromJson(data['data']);
        }
      }
      throw Exception('Failed to update banner');
    } catch (e) {
      print('Error updating banner: $e');
      throw Exception('Error: $e');
    }
  }

  /// Xóa banner (Admin)
  Future<bool> deleteBanner(String id) async {
    try {
      final response = await http.delete(
        Uri.parse('${ApiConfig.baseUrl}/banners/$id'),
      );

      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        return data['success'] == true;
      }
      return false;
    } catch (e) {
      print('Error deleting banner: $e');
      return false;
    }
  }
}
