# DESIGN STUDIO

Ứng dụng thiết kế đồ họa đồng phục (Bảng Size 16:9 • Bảng Màu • Tạo Poster 9:16 • Phối Màu Phôi Áo 3D 2 Mặt), tách riêng độc lập kèm API tách nền AI cục bộ.

## Tính năng chính
- **Phối Màu Phôi Áo 3D (Trước & Sau):** Phôi 3D studio 2 mặt (Áo Thun Cổ Tròn & Áo Polo Phối), đổi màu độc lập Thân / Tay / Bo tay / Cổ / Sọc 1 & Sọc 2 (`Trơn`, `1 sọc`, `2 sọc`), gắn logo riêng từng mặt và xuất PNG nền trong suốt (từng mặt hoặc ghép ngang 2 mặt).
- **Bảng Size (16:9):** Thiết kế và xuất ảnh bảng thông số size đồng phục chuẩn 16:9.
- **Bảng Màu Vải:** Quản lý và xuất bảng màu vải thương hiệu.
- **Tạo Poster (9:16):** Tạo poster giới thiệu sản phẩm đồng phục kèm tách nền AI.

## Yêu cầu môi trường
- **Node.js** >= 20
- **Python** >= 3.10 (nếu chạy API tách nền AI tại `server.py`)

## Cài đặt & Đóng gói

### 1. Cài đặt dependencies
Frontend:
```powershell
npm install
```

Backend tách nền AI (tùy chọn):
```powershell
python -m venv venv
.\venv\Scripts\activate
pip install -r requirements.txt
```

### 2. Chạy phát triển (Dev)
- Chạy nhanh cả Backend (`8200`) + Frontend (`5175`) trên Windows:
  ```bat
  start_design_studio.bat
  ```
- Hoặc mở 2 terminal riêng:
  ```powershell
  python server.py
  npm run dev
  ```
  Truy cập `http://localhost:5175`.

### 3. Đóng gói bản Production
```powershell
npm run build
npm run preview
```
Thư mục kết quả được xuất tại `dist/`.
