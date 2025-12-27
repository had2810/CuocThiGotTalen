import 'package:flutter/material.dart';
import '../../models/category.dart';
import '../services/admin_service.dart';
import '../widgets/category_dialog.dart';

class CategoriesManagement extends StatefulWidget {
  const CategoriesManagement({super.key});

  @override
  State<CategoriesManagement> createState() => _CategoriesManagementState();
}

class _CategoriesManagementState extends State<CategoriesManagement> {
  final AdminService _adminService = AdminService();
  List<Category> _categories = [];
  bool _isLoading = true;
  int _currentPage = 1;
  int _totalPages = 1;

  @override
  void initState() {
    super.initState();
    _loadCategories();
  }

  Future<void> _loadCategories() async {
    setState(() => _isLoading = true);
    try {
      final result = await _adminService.getCategories(page: _currentPage);
      setState(() {
        _categories = result['items'];
        _totalPages = result['totalPages'] ?? 1;
        _isLoading = false;
      });
    } catch (e) {
      print('Error loading categories: $e');
      setState(() => _isLoading = false);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Error: $e')),
        );
      }
    }
  }

  Future<void> _deleteCategory(Category category) async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Confirm Delete'),
        content: Text('Are you sure you want to delete "${category.title}"?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('Cancel'),
          ),
          ElevatedButton(
            onPressed: () => Navigator.pop(context, true),
            style: ElevatedButton.styleFrom(backgroundColor: Colors.red),
            child: const Text('Delete'),
          ),
        ],
      ),
    );

    if (confirm == true && category.id != null) {
      try {
        final success = await _adminService.deleteCategory(category.id!);
        if (success) {
          _loadCategories();
          if (mounted) {
            ScaffoldMessenger.of(context).showSnackBar(
              const SnackBar(content: Text('Category deleted successfully')),
            );
          }
        }
      } catch (e) {
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(content: Text('Error deleting category: $e')),
          );
        }
      }
    }
  }

  void _showCategoryDialog([Category? category]) {
    showDialog(
      context: context,
      builder: (context) => CategoryDialog(
        category: category,
        onSaved: _loadCategories,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Categories Management'),
        actions: [
          ElevatedButton.icon(
            onPressed: () => _showCategoryDialog(),
            icon: const Icon(Icons.add),
            label: const Text('Add Category'),
            style: ElevatedButton.styleFrom(
              backgroundColor: Colors.blue,
              foregroundColor: Colors.white,
            ),
          ),
          const SizedBox(width: 16),
        ],
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator())
          : Column(
              children: [
                Expanded(
                  child: SingleChildScrollView(
                    padding: const EdgeInsets.all(16),
                    child: PaginatedDataTable(
                      header: Text('Total Categories: ${_categories.length}'),
                      rowsPerPage: _categories.isEmpty ? 1 : (_categories.length > 10 ? 10 : _categories.length),
                      availableRowsPerPage: const [10, 20, 50],
                      columns: const [
                        DataColumn(label: Text('ID')),
                        DataColumn(label: Text('Image')),
                        DataColumn(label: Text('Name')),
                        DataColumn(label: Text('Description')),
                        DataColumn(label: Text('Actions')),
                      ],
                      source: _CategoriesDataSource(
                        categories: _categories,
                        onEdit: _showCategoryDialog,
                        onDelete: _deleteCategory,
                      ),
                    ),
                  ),
                ),
                
                // Pagination
                if (_totalPages > 1)
                  Padding(
                    padding: const EdgeInsets.all(16),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        IconButton(
                          onPressed: _currentPage > 1
                              ? () {
                                  setState(() => _currentPage--);
                                  _loadCategories();
                                }
                              : null,
                          icon: const Icon(Icons.chevron_left),
                        ),
                        Text('Page $_currentPage of $_totalPages'),
                        IconButton(
                          onPressed: _currentPage < _totalPages
                              ? () {
                                  setState(() => _currentPage++);
                                  _loadCategories();
                                }
                              : null,
                          icon: const Icon(Icons.chevron_right),
                        ),
                      ],
                    ),
                  ),
              ],
            ),
    );
  }
}

class _CategoriesDataSource extends DataTableSource {
  final List<Category> categories;
  final Function(Category) onEdit;
  final Function(Category) onDelete;

  _CategoriesDataSource({
    required this.categories,
    required this.onEdit,
    required this.onDelete,
  });

  @override
  DataRow getRow(int index) {
    final category = categories[index];
    return DataRow(cells: [
      DataCell(Text(category.id?.substring(0, 8) ?? 'N/A')),
      DataCell(
        category.image != null
            ? Image.network(
                category.image!,
                width: 50,
                height: 50,
                fit: BoxFit.cover,
                errorBuilder: (context, error, stackTrace) =>
                    const Icon(Icons.broken_image),
              )
            : const Icon(Icons.image_not_supported),
      ),
      DataCell(Text(category.title)),
      DataCell(Text(category.description ?? 'No description')),
      DataCell(
        Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            IconButton(
              icon: const Icon(Icons.edit, color: Colors.blue),
              onPressed: () => onEdit(category),
            ),
            IconButton(
              icon: const Icon(Icons.delete, color: Colors.red),
              onPressed: () => onDelete(category),
            ),
          ],
        ),
      ),
    ]);
  }

  @override
  bool get isRowCountApproximate => false;

  @override
  int get rowCount => categories.length;

  @override
  int get selectedRowCount => 0;
}
