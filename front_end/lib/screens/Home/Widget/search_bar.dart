import 'package:do_an_lap_trinh_mobile/constants.dart';
import 'package:flutter/material.dart';

class MySearchBar extends StatefulWidget {
  final Function(String)? onSearch;
  final Function(String)? onSearchChanged;
  
  const MySearchBar({
    super.key,
    this.onSearch,
    this.onSearchChanged,
  });

  @override
  State<MySearchBar> createState() => _MySearchBarState();
}

class _MySearchBarState extends State<MySearchBar> {
  final TextEditingController _searchController = TextEditingController();

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      height: 55,
      width: double.infinity,
      decoration: BoxDecoration(
        color: kcontentColor,
        borderRadius: BorderRadius.circular(30),
      ),
      padding: const EdgeInsets.symmetric(horizontal: 25, vertical: 5),
      child: Row(
        children: [
          Icon(Icons.search, color: Colors.grey, size: 30),
          SizedBox(width: 10),
          Flexible(
            flex: 4,
            child: TextField(
              controller: _searchController,
              keyboardType: TextInputType.text,
              textInputAction: TextInputAction.search,
              textCapitalization: TextCapitalization.none,
              decoration: InputDecoration(
                hintText: "Tìm kiếm...",
                border: InputBorder.none,
              ),
              onChanged: (value) {
                // Tìm kiếm real-time khi người dùng nhập
                widget.onSearchChanged?.call(value);
              },
              onSubmitted: (value) {
                // Tìm kiếm khi nhấn nút search trên bàn phím
                print('🔍 Search button pressed with value: "$value"');
                widget.onSearch?.call(value);
              },
            ),
          ),
          Container(height: 25, width: 1.5, color: Colors.grey),
          IconButton(
            onPressed: () {
              // TODO: Implement filter
            },
            icon: const Icon(Icons.tune, color: Colors.grey),
          ),
        ],
      ),
    );
  }
}
