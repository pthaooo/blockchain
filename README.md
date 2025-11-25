# 📦 NFT MARKETPLACE & SUPPLY CHAIN (HYBRID MODEL)

Dự án Blockchain tích hợp Thương mại điện tử và Chuỗi cung ứng (Supply Chain).
**Điểm đặc biệt:** Kết hợp mô hình Hybrid - Web3 (Người mua/bán dùng ví Metamask) và Web2 (Shipper không cần ví Blockchain).

---

## ✨ TÍNH NĂNG CHÍNH

### 1. 🛒 Marketplace (Sàn giao dịch)
- **Mint NFT:** Bất kỳ ai cũng có thể đăng bán sản phẩm (Ảnh, Tên, Giá, Danh mục...).
- **Dynamic Categories:** Hệ thống tự động gợi ý danh mục dựa trên dữ liệu thực tế đang có trên sàn.
- **Mua hàng:** Thanh toán bằng ETH (Mạng Testnet Sepolia).
- **Resell (Bán lại):** Thị trường thứ cấp - Khách hàng sau khi nhận hàng và xác nhận có thể bán lại sản phẩm.
- **Bộ lọc thông minh:** Lọc theo Danh mục, Sắp xếp theo Giá/Thời gian.

### 2. 🚛 Logistics (Cổng Shipper - No Wallet)
- **Cơ chế Relayer:** Shipper cập nhật trạng thái đơn hàng mà **KHÔNG CẦN VÍ METAMASK**.
- **Gasless:** Hệ thống (Server) tự động ký và trả phí Gas thay cho Shipper thông qua ví Relayer.
- **Quy trình vận chuyển:** `Chờ lấy hàng` -> `Đã lấy` -> `Đang giao` -> `Đã đến nơi`.
- **Dashboard:** Xem danh sách đơn hàng cần giao theo thời gian thực (Real-time).

### 3. 🔍 Traceability (Minh bạch nguồn gốc)
- Tra cứu lịch sử vòng đời sản phẩm: `Sản xuất` -> `Đặt hàng` -> `Vận chuyển` -> `Khách nhận`.
- Dữ liệu lưu vĩnh viễn trên Blockchain, minh bạch thời gian, địa điểm và người thực hiện.

---

## 📂 CẤU TRÚC DỰ ÁN (NƠI CÁC BẠN VÀO CONFIG)

Dự án được chia làm 2 thư mục chính. Bạn cần chú ý các file cấu hình sau để hệ thống hoạt động:

### 1. Backend (`/blockchain`)
Chứa Smart Contract và Script deploy (Hardhat).
- **Code Contract:** `contracts/SupplyChain.sol`
- **Cấu hình Mạng/Ví:** `.env`.

### 2. Frontend (`/frontend`)
Giao diện Next.js tương tác với Contract.
- **Cấu hình kết nối:** `.env.local`
  - `NEXT_PUBLIC_RPC_URL`: Link kết nối mạng Sepolia (Alchemy/Infura).
  - `NEXT_PUBLIC_RELAYER_PRIVATE_KEY`: Private Key của ví hệ thống (ví trả tiền Gas hộ Shipper).
  - `NEXT_PUBLIC_CONTRACT_ADDRESS`: Địa chỉ Smart Contract sau khi deploy.
- **API Relayer:** `src/app/api/shipper/route.ts` (Backend xử lý logic ký thay Shipper).
- **ABI:** `src/app/contract.json` (File định nghĩa hàm Contract - Cần update khi sửa code Solidity).
- **Giao diện chính:** `src/app/page.tsx`
- **Giao diện shipper:** `src/app/shipper/page.tsx`
- **API Route để xử lý yêu cầu từ Shipper:** `frontend/src/app/api/shipper/route.ts`
- **Minh bạch vòng đời của sản phẩm:** `frontend/src/app/verify/page.tsx`

---

## 🚀 HƯỚNG DẪN CÀI ĐẶT & CHẠY

**Yêu cầu:** Máy đã cài [Node.js](https://nodejs.org/) (Khuyên dùng v18 trở lên).

### Bước 1: Cài đặt thư viện (Install Dependencies)
Do file dự án đã được nén gọn (đã loại bỏ `node_modules`), bạn cần tải lại thư viện cho cả 2 phần.

1. **Cài cho Backend:**
   ```bash
   cd blockchain
   npm install
2. **Cài cho Frontend:**
   ```bash
   cd ../frontend
   npm install
## **Bước 2: Deploy Smart Contract (có sẵn file .env rồi nên skip, ở đây mang tính hướng dẫn deploy lại từ đầu thôi :D )**
### 🔧 Deploy contract mới
```bash
cd blockchain
npx hardhat run scripts/deploy.js --network sepolia

```
### 📝 Quan trọng:
- Copy **địa chỉ Contract mới** → dán vào `frontend/.env.local`
- Cập nhật contract với Frontend:
```bash
cp frontend-artifacts/contract.json ../frontend/src/app/contract.json
```
---

## **Bước 3: Khởi chạy ứng dụng**
```bash
cd ../frontend
npm run dev
```

---

## 🌐 **TRUY CẬP ỨNG DỤNG**

| Trang | Đường dẫn | Mô tả |
|------|-----------|-------|
| Trang chủ | http://localhost:3000 | Khách mua & Người bán (cần ví Metamask) |
| Shipper Portal | http://localhost:3000/shipper | Shipper (không cần ví, test LAN) |
| Tra cứu | http://localhost:3000/verify | Kiểm tra nguồn gốc sản phẩm |
| Kho của tôi | http://localhost:3000/my-assets | Quản lý tài sản & bán lại |

---

## 📱 **Test LAN (Mạng nội bộ)**

Nếu muốn test trên điện thoại hoặc máy khác cùng WiFi:

Thay `localhost` bằng IP máy chạy frontend:

```
http://192.168.1.130:3000/shipper
```

---
---

## ⚠️ **TROUBLESHOOTING – Sửa lỗi thường gặp - Liên hệ Chat gi pi ti nhanh hơn là đọc ở dưới đây**

### ❌ Lỗi “0x” hoặc “Bad Data” (Trang Shipper)
**Nguyên nhân:** Contract Address sai hoặc contract chưa deploy lên Sepolia  
**Cách khắc phục:** Deploy lại và cập nhật `NEXT_PUBLIC_CONTRACT_ADDRESS`

---

### ❌ Shipper cập nhật thất bại
- Kiểm tra ví **Relayer** còn ETH Sepolia không  
- Kiểm tra kết nối RPC URL

---

### ❌ Không thấy nút “Bán lại”
Chỉ xuất hiện khi quy trình hoàn tất:

1. Shipper giao xong (**Status 3**)  
2. User vào **Kho của tôi** → bấm **Xác nhận đã nhận** (**Status 4**)  
3. Lúc này nút **Resell** mới hiện

---

## 🧑‍💻 Project Developed by Vanessa – 2025
