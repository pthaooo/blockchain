// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract SupplyChain is ERC721URIStorage, Ownable {
    uint256 public productCount;
    
    // Địa chỉ ví hệ thống (Backend API) được phép update hộ Shipper
    address public systemRelayer;

    enum Status { Manufactured, Shipped, InTransit, Delivered, Received }

    struct Product {
        uint256 id;
        string name;
        string category;      // Danh mục
        string description;
        string imageURL;
        uint256 price;
        address payable currentOwner;
        address manufacturer;
        Status status;
        bool isForSale;
        uint256 timestamp;
        string location;
    }

    struct StatusHistory {
        Status status;
        uint256 timestamp;
        address updatedByWallet; // Ví thực hiện transaction
        string shipperName;      // Tên Shipper (nếu có)
        string location;
        string notes;
    }

    mapping(uint256 => Product) public products;
    mapping(uint256 => StatusHistory[]) public productHistory;
    
    // Danh sách các danh mục sản phẩm
    string[] public categories;

    // Events
    event ProductCreated(uint256 indexed id, string name, string category, uint256 price);
    event ProductPurchased(uint256 indexed id, address buyer, uint256 price);
    event StatusUpdated(uint256 indexed id, Status status, string location, string shipperName);
    event ProductListed(uint256 indexed id, uint256 price);

    constructor() ERC721("SupplyChainNFT", "SCN") Ownable(msg.sender) {
        systemRelayer = msg.sender;
        // Khởi tạo vài danh mục mẫu
        categories.push("Electronics");
        categories.push("Fashion");
        categories.push("Food");
        categories.push("Art");
    }

    // --- ADMIN FUNCTIONS ---
    function setSystemRelayer(address _relayer) external onlyOwner {
        systemRelayer = _relayer;
    }

    function addCategory(string memory _category) external onlyOwner {
        categories.push(_category);
    }
    
    // Hàm lấy danh sách category cho Frontend
    function getCategories() external view returns (string[] memory) {
        return categories;
    }

    // --- CORE FUNCTIONS ---

    // 1. TẠO SẢN PHẨM (Ai cũng làm được - Marketplace)
    function createProduct(
        string memory _name,
        string memory _category,
        string memory _desc,
        string memory _loc,
        string memory _imageURL,
        uint256 _price
    ) external {
        productCount++;
        uint256 newItemId = productCount;

        _safeMint(msg.sender, newItemId);
        _setTokenURI(newItemId, _imageURL);

        products[newItemId] = Product({
            id: newItemId,
            name: _name,
            category: _category,
            description: _desc,
            imageURL: _imageURL,
            price: _price,
            currentOwner: payable(msg.sender),
            manufacturer: msg.sender,
            status: Status.Manufactured,
            isForSale: true,
            timestamp: block.timestamp,
            location: _loc
        });

        productHistory[newItemId].push(StatusHistory(Status.Manufactured, block.timestamp, msg.sender, "Seller", _loc, "Product Created"));
        emit ProductCreated(newItemId, _name, _category, _price);
    }

    // 2. MUA SẢN PHẨM
    function purchaseProduct(uint256 _id) external payable {
        Product storage p = products[_id];
        address seller = ownerOf(_id);

        require(p.isForSale, "Not for sale");
        require(msg.value >= p.price, "Not enough ETH");
        require(msg.sender != seller, "Seller cannot buy own product");

        // Chuyển tiền cho người bán
        payable(seller).transfer(msg.value);

        // Chuyển quyền sở hữu NFT
        _transfer(seller, msg.sender, _id);

        // Cập nhật dữ liệu
        p.currentOwner = payable(msg.sender);
        p.isForSale = false; // Mua xong mặc định đóng bán

        productHistory[_id].push(StatusHistory(Status.Received, block.timestamp, msg.sender, "Customer", "Market", "Purchased"));
        emit ProductPurchased(_id, msg.sender, p.price);
    }

    // 3. BÁN LẠI (RESELL)
    function listForSale(uint256 _id, uint256 _newPrice) external {
        require(ownerOf(_id) == msg.sender, "Only owner can list");
        require(_newPrice > 0, "Price must be > 0");

        products[_id].isForSale = true;
        products[_id].price = _newPrice;

        emit ProductListed(_id, _newPrice);
    }

    // 4. UPDATE TRẠNG THÁI (Hỗ trợ Shipper Name)
    function updateStatus(
        uint256 _id, 
        Status _status, 
        string memory _loc, 
        string memory _notes,
        string memory _shipperName
    ) external {
        // Chỉ cho phép Owner, Admin hoặc Relayer (Shipper System)
        require(
            ownerOf(_id) == msg.sender || 
            owner() == msg.sender || 
            msg.sender == systemRelayer, 
            "Not authorized"
        );

        products[_id].status = _status;
        products[_id].location = _loc;
        
        productHistory[_id].push(StatusHistory(_status, block.timestamp, msg.sender, _shipperName, _loc, _notes));
        emit StatusUpdated(_id, _status, _loc, _shipperName);
    }

    // Helpers
    function getProduct(uint256 _id) external view returns (Product memory) { return products[_id]; }
    function getProductHistory(uint256 _id) external view returns (StatusHistory[] memory) { return productHistory[_id]; }
}
