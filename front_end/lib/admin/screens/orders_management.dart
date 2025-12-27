import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import '../models/order.dart';
import '../services/admin_service.dart';

class OrdersManagement extends StatefulWidget {
  const OrdersManagement({super.key});

  @override
  State<OrdersManagement> createState() => _OrdersManagementState();
}

class _OrdersManagementState extends State<OrdersManagement> {
  final AdminService _adminService = AdminService();
  List<Order> _orders = [];
  bool _isLoading = true;
  String? _selectedStatus;

  final List<String> _statuses = [
    'All',
    'pending',
    'processing',
    'completed',
    'cancelled',
  ];

  @override
  void initState() {
    super.initState();
    _loadOrders();
  }

  Future<void> _loadOrders() async {
    setState(() => _isLoading = true);
    try {
      final orders = await _adminService.getAllOrders(
        status: _selectedStatus == 'All' ? null : _selectedStatus,
      );
      setState(() {
        _orders = orders;
        _isLoading = false;
      });
    } catch (e) {
      print('Error loading orders: $e');
      setState(() => _isLoading = false);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Error: $e')),
        );
      }
    }
  }

  Future<void> _updateOrderStatus(Order order, String newStatus) async {
    try {
      await _adminService.updateOrderStatus(order.id!, newStatus);
      _loadOrders();
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Order status updated successfully')),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Error updating order: $e')),
        );
      }
    }
  }

  void _showOrderDetails(Order order) {
    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: Text('Order #${order.id?.substring(0, 8)}'),
        content: SizedBox(
          width: 500,
          child: SingleChildScrollView(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                _buildInfoRow('Customer:', order.userName ?? order.userId),
                _buildInfoRow('Status:', order.status),
                _buildInfoRow('Payment:', order.paymentMethod),
                _buildInfoRow('Total:', '${order.totalAmount.toStringAsFixed(0)}đ'),
                if (order.createdAt != null)
                  _buildInfoRow(
                    'Created:',
                    DateFormat('dd/MM/yyyy HH:mm').format(order.createdAt!),
                  ),
                const Divider(height: 24),
                const Text(
                  'Items:',
                  style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
                ),
                const SizedBox(height: 8),
                ...order.items.map((item) => Padding(
                      padding: const EdgeInsets.symmetric(vertical: 4),
                      child: Row(
                        children: [
                          if (item.productImage != null)
                            Image.network(
                              item.productImage!,
                              width: 50,
                              height: 50,
                              fit: BoxFit.cover,
                              errorBuilder: (context, error, stackTrace) =>
                                  const Icon(Icons.broken_image),
                            ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  item.productName ?? 'Unknown Product',
                                  style: const TextStyle(fontWeight: FontWeight.w500),
                                ),
                                Text('Qty: ${item.quantity} x ${item.price.toStringAsFixed(0)}đ'),
                              ],
                            ),
                          ),
                          Text(
                            '${(item.quantity * item.price).toStringAsFixed(0)}đ',
                            style: const TextStyle(fontWeight: FontWeight.bold),
                          ),
                        ],
                      ),
                    )),
              ],
            ),
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('Close'),
          ),
        ],
      ),
    );
  }

  Widget _buildInfoRow(String label, String value) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 100,
            child: Text(
              label,
              style: const TextStyle(fontWeight: FontWeight.w500),
            ),
          ),
          Expanded(child: Text(value)),
        ],
      ),
    );
  }

  Color _getStatusColor(String status) {
    switch (status.toLowerCase()) {
      case 'pending':
        return Colors.orange;
      case 'processing':
        return Colors.blue;
      case 'completed':
        return Colors.green;
      case 'cancelled':
        return Colors.red;
      default:
        return Colors.grey;
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Orders Management'),
        actions: [
          DropdownButton<String>(
            value: _selectedStatus ?? 'All',
            items: _statuses.map((status) {
              return DropdownMenuItem(
                value: status,
                child: Text(status.toUpperCase()),
              );
            }).toList(),
            onChanged: (value) {
              setState(() {
                _selectedStatus = value == 'All' ? null : value;
              });
              _loadOrders();
            },
          ),
          const SizedBox(width: 16),
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: _loadOrders,
          ),
          const SizedBox(width: 16),
        ],
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator())
          : _orders.isEmpty
              ? const Center(child: Text('No orders found'))
              : SingleChildScrollView(
                  padding: const EdgeInsets.all(16),
                  child: PaginatedDataTable(
                    header: Text('Total Orders: ${_orders.length}'),
                    rowsPerPage: _orders.length > 10 ? 10 : _orders.length,
                    availableRowsPerPage: const [10, 20, 50],
                    columns: const [
                      DataColumn(label: Text('Order ID')),
                      DataColumn(label: Text('Customer')),
                      DataColumn(label: Text('Items')),
                      DataColumn(label: Text('Total')),
                      DataColumn(label: Text('Status')),
                      DataColumn(label: Text('Date')),
                      DataColumn(label: Text('Actions')),
                    ],
                    source: _OrdersDataSource(
                      orders: _orders,
                      onStatusChange: _updateOrderStatus,
                      onViewDetails: _showOrderDetails,
                      getStatusColor: _getStatusColor,
                    ),
                  ),
                ),
    );
  }
}

class _OrdersDataSource extends DataTableSource {
  final List<Order> orders;
  final Function(Order, String) onStatusChange;
  final Function(Order) onViewDetails;
  final Color Function(String) getStatusColor;

  _OrdersDataSource({
    required this.orders,
    required this.onStatusChange,
    required this.onViewDetails,
    required this.getStatusColor,
  });

  @override
  DataRow getRow(int index) {
    final order = orders[index];
    return DataRow(cells: [
      DataCell(Text(order.id?.substring(0, 8) ?? 'N/A')),
      DataCell(Text(order.userName ?? order.userId.substring(0, 8))),
      DataCell(Text('${order.items.length} items')),
      DataCell(Text('${order.totalAmount.toStringAsFixed(0)}đ')),
      DataCell(
        Chip(
          label: Text(
            order.status.toUpperCase(),
            style: const TextStyle(color: Colors.white, fontSize: 12),
          ),
          backgroundColor: getStatusColor(order.status),
        ),
      ),
      DataCell(
        Text(
          order.createdAt != null
              ? DateFormat('dd/MM/yy').format(order.createdAt!)
              : 'N/A',
        ),
      ),
      DataCell(
        Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            IconButton(
              icon: const Icon(Icons.visibility, color: Colors.blue),
              onPressed: () => onViewDetails(order),
              tooltip: 'View Details',
            ),
            PopupMenuButton<String>(
              icon: const Icon(Icons.more_vert),
              tooltip: 'Change Status',
              onSelected: (status) => onStatusChange(order, status),
              itemBuilder: (context) => [
                const PopupMenuItem(value: 'pending', child: Text('Pending')),
                const PopupMenuItem(value: 'processing', child: Text('Processing')),
                const PopupMenuItem(value: 'completed', child: Text('Completed')),
                const PopupMenuItem(value: 'cancelled', child: Text('Cancelled')),
              ],
            ),
          ],
        ),
      ),
    ]);
  }

  @override
  bool get isRowCountApproximate => false;

  @override
  int get rowCount => orders.length;

  @override
  int get selectedRowCount => 0;
}
