import 'package:flutter/material.dart';
import '../../models/product.dart';
import '../../models/category.dart';
import '../services/admin_service.dart';
import '../widgets/product_dialog.dart';

class ProductsManagement extends StatefulWidget {
  const ProductsManagement({super.key});

  @override
  State<ProductsManagement> createState() => _ProductsManagementState();
}

class _ProductsManagementState extends State<ProductsManagement> {
  final AdminService _adminService = AdminService();
  List<Product> _products = [];
  List<Category> _categories = [];
  bool _isLoading = true;
  int _currentPage = 1;
  int _totalPages = 1;
  String? _selectedCategory;
  String _searchQuery = '';
  final TextEditingController _searchController = TextEditingController();

  @override
  void initState() {
    super.initState();
    _loadData();
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  Future<void> _loadData() async {
    await Future.wait([
      _loadProducts(),
      _loadCategories(),
    ]);
  }

  Future<void> _loadProducts() async {
    setState(() => _isLoading = true);
    try {
      final result = await _adminService.getProducts(
        page: _currentPage,
        category: _selectedCategory,
        search: _searchQuery.isNotEmpty ? _searchQuery : null,
      );
      setState(() {
        _products = result['items'];
        _totalPages = result['totalPages'] ?? 1;
        _isLoading = false;
      });
    } catch (e) {
      print('Error loading products: $e');
      setState(() => _isLoading = false);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Error: $e')),
        );
      }
    }
  }

  Future<void> _loadCategories() async {
    try {
      final result = await _adminService.getCategories();
      setState(() {
        _categories = result['items'];
      });
    } catch (e) {
      print('Error loading categories: $e');
    }
  }

  Future<void> _deleteProduct(Product product) async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Confirm Delete'),
        content: Text('Are you sure you want to delete "${product.title}"?'),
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

    if (confirm == true && product.id != null) {
      try {
        final success = await _adminService.deleteProduct(product.id!);
        if (success) {
          _loadProducts();
          if (mounted) {
            ScaffoldMessenger.of(context).showSnackBar(
              const SnackBar(content: Text('Product deleted successfully')),
            );
          }
        }
      } catch (e) {
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(content: Text('Error deleting product: $e')),
          );
        }
      }
    }
  }

  void _showProductDialog([Product? product]) {
    showDialog(
      context: context,
      builder: (context) => ProductDialog(
        product: product,
        categories: _categories,
        onSaved: _loadProducts,
      ),
    );
  }

  void _onSearch(String value) {
    setState(() {
      _searchQuery = value;
      _currentPage = 1;
    });
    _loadProducts();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Products Management'),
        actions: [
          // Search
          SizedBox(
            width: 300,
            child: Padding(
              padding: const EdgeInsets.symmetric(vertical: 8),
              child: TextField(
                controller: _searchController,
                decoration: InputDecoration(
                  hintText: 'Search products...',
                  prefixIcon: const Icon(Icons.search),
                  suffixIcon: _searchQuery.isNotEmpty
                      ? IconButton(
                          icon: const Icon(Icons.clear),
                          onPressed: () {
                            _searchController.clear();
                            _onSearch('');
                          },
                        )
                      : null,
                  filled: true,
                  fillColor: Colors.white,
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(8),
                  ),
                  contentPadding: const EdgeInsets.symmetric(horizontal: 16),
                ),
                onSubmitted: _onSearch,
              ),
            ),
          ),
          const SizedBox(width: 16),
          
          // Category Filter
          DropdownButton<String?>(
            value: _selectedCategory,
            hint: const Text('All Categories'),
            items: [
              const DropdownMenuItem(value: null, child: Text('All Categories')),
              ..._categories.map((cat) => DropdownMenuItem(
                    value: cat.id,
                    child: Text(cat.title),
                  )),
            ],
            onChanged: (value) {
              setState(() {
                _selectedCategory = value;
                _currentPage = 1;
              });
              _loadProducts();
            },
          ),
          const SizedBox(width: 16),
          
          // Add Button
          ElevatedButton.icon(
            onPressed: () => _showProductDialog(),
            icon: const Icon(Icons.add),
            label: const Text('Add Product'),
            style: ElevatedButton.styleFrom(
              backgroundColor: Colors.green,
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
                      header: Text('Total Products: ${_products.length}'),
                      rowsPerPage: _products.isEmpty ? 1 : (_products.length > 10 ? 10 : _products.length),
                      availableRowsPerPage: const [10, 20, 50],
                      columns: const [
                        DataColumn(label: Text('ID')),
                        DataColumn(label: Text('Image')),
                        DataColumn(label: Text('Name')),
                        DataColumn(label: Text('Price')),
                        DataColumn(label: Text('Category')),
                        DataColumn(label: Text('Description')),
                        DataColumn(label: Text('Actions')),
                      ],
                      source: _ProductsDataSource(
                        products: _products,
                        onEdit: _showProductDialog,
                        onDelete: _deleteProduct,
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
                                  _loadProducts();
                                }
                              : null,
                          icon: const Icon(Icons.chevron_left),
                        ),
                        Text('Page $_currentPage of $_totalPages'),
                        IconButton(
                          onPressed: _currentPage < _totalPages
                              ? () {
                                  setState(() => _currentPage++);
                                  _loadProducts();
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

class _ProductsDataSource extends DataTableSource {
  final List<Product> products;
  final Function(Product) onEdit;
  final Function(Product) onDelete;

  _ProductsDataSource({
    required this.products,
    required this.onEdit,
    required this.onDelete,
  });

  @override
  DataRow getRow(int index) {
    final product = products[index];
    return DataRow(cells: [
      DataCell(Text(product.id?.substring(0, 8) ?? 'N/A')),
      DataCell(
        product.image != null
            ? Image.network(
                product.image!,
                width: 50,
                height: 50,
                fit: BoxFit.cover,
                errorBuilder: (context, error, stackTrace) =>
                    const Icon(Icons.broken_image),
              )
            : const Icon(Icons.image_not_supported),
      ),
      DataCell(Text(product.title)),
      DataCell(Text('${product.price.toStringAsFixed(0)}đ')),
      DataCell(Text(product.category ?? 'N/A')),
      DataCell(
        SizedBox(
          width: 200,
          child: Text(
            product.description,
            maxLines: 2,
            overflow: TextOverflow.ellipsis,
          ),
        ),
      ),
      DataCell(
        Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            IconButton(
              icon: const Icon(Icons.edit, color: Colors.blue),
              onPressed: () => onEdit(product),
            ),
            IconButton(
              icon: const Icon(Icons.delete, color: Colors.red),
              onPressed: () => onDelete(product),
            ),
          ],
        ),
      ),
    ]);
  }

  @override
  bool get isRowCountApproximate => false;

  @override
  int get rowCount => products.length;

  @override
  int get selectedRowCount => 0;
}
