# Phối Màu Áo 3D Hai Mặt (Trước & Sau) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Nâng cấp công cụ Phối Màu Áo (`MockupColorPage`) từ ảnh chụp 2D một mặt sang bộ ảnh render 3D studio 2 mặt (Trước & Sau) cho cả Áo Thun Cổ Tròn và Áo Polo Phối, khắc phục dứt điểm lỗi hở mép viền bo tay và hỗ trợ gắn logo độc lập cho từng mặt kèm chế độ xem/xuất 2 mặt.

**Architecture:** Sinh bộ ảnh phôi 3D trắng tách nền cho cả Mặt trước và Mặt sau của Áo Thun Cổ Tròn và Áo Polo Phối, kết hợp kịch bản Python tạo mask phân vùng (`R`=Cổ, `G`=Tay, `B`=Bo tay) và mask sọc/nút (`R`=Sọc 1, `G`=Sọc 2, `B`=Nút) phủ khít tới tận mép `alpha > 0` của bo tay. Trên giao diện React, mở rộng `ShirtMockupItem` với dữ liệu mặt sau tùy chọn, tách cấu hình logo theo từng mặt (`front` / `back`) trong khi dùng chung bộ màu/kiểu sọc cho cả hai canvas, và hỗ trợ 3 chế độ xem (`Mặt trước`, `Mặt sau`, `Xem 2 mặt`) cùng xuất PNG tương ứng.

**Tech Stack:** React 19, TypeScript, Vite 8, HTML5 Canvas 2D (`shirtColorizer.ts`), Python 3 (`Pillow`, `numpy`, `scipy`, `rembg`), `image-generator`.

**Spec:** Thiết kế ngắn đã được người dùng duyệt ("Chốt"): bộ ảnh render 3D studio 2 mặt Trước/Sau cho cả 2 phôi mặc định, đồng bộ màu/sọc 2 mặt, tách logo độc lập Trước/Sau, hỗ trợ xem & xuất từng mặt hoặc ghép ngang 2 mặt.

## Global Constraints

- Không cài thêm dependency npm mới; giữ nguyên luồng build `npm run build` (`tsc -b && vite build`).
- Toàn bộ file mask PNG (`*-zones.png`, `*-stripes.png`) bắt buộc có kênh `alpha = 255` đồng nhất trên toàn ảnh để tránh lỗi premultiplied-alpha của trình duyệt làm sai lệch trọng số `R/G/B`.
- Kích thước pixel của `imageUrl` / `zoneMaskUrl` / `stripeMaskUrl` trên cùng một mặt phải khớp nhau tuyệt đối (`width x height`).
- Giữ nguyên khả năng hoạt động cho phôi 1 mặt do người dùng tự upload (khi `backImageUrl` không có, tự ẩn/vô hiệu nút Mặt sau & Xem 2 mặt một cách mượt mà).
- Toàn bộ nhãn giao diện bằng tiếng Việt có dấu, đồng bộ phong cách màu `#006139` của Design Studio.

## Review Focus

- **Hở viền trắng ở bo tay:** Trên phôi Polo 3D cả mặt trước và mặt sau, phần mặt trong của vòng bo tay hoặc mép dưới gấu tay không được sót pixel trắng chưa nhuộm khi đặt `cuffs = '#006139'` và `sleeves = '#F8FAFC'`.
- **Nút áo mặt trước bị nhuộm màu khi đổi màu thân áo:** 2 nút áo trên trụ cổ Polo 3D mặt trước phải được mask ở kênh `B` của `stripeMaskUrl` để giữ màu trung tính tự nhiên.
- **Lật mặt làm mất logo hoặc ghi đè logo mặt kia:** Upload/kéo/đổi kích thước logo ở `Mặt trước` không được làm thay đổi `Mặt sau` và ngược lại.
- **Tài nguyên custom 1 mặt:** Khi chọn phôi tự upload (chỉ có mặt trước), UI phải tự đưa `activeViewMode` về `'front'` và không báo lỗi thiếu ảnh mặt sau.
- **Xuất PNG nền trong suốt ở chế độ `Xem 2 mặt`:** File PNG xuất ra ở chế độ `both` phải chứa đầy đủ cả Mặt trước (trái) + logo mặt trước và Mặt sau (phải) + logo mặt sau trên nền trong suốt (`alpha = 0` ngoài vùng áo).

---

### Task 1: Tạo bộ ảnh render 3D studio 2 mặt (Trước & Sau) cho Polo và Áo Thun

**Files:**
- Create: `public/mockups/ao-polo-3d-front.png`
- Create: `public/mockups/ao-polo-3d-back.png`
- Create: `public/mockups/ao-thun-3d-front.png`
- Create: `public/mockups/ao-thun-3d-back.png`
- Scratch helper: `scratch/prepare_3d_renders.py`

**Interfaces:**
- Produces: 4 file PNG nền trong suốt (`RGBA`, nền sạch `alpha = 0`, vải trắng/xám sáng rõ nếp gấp 3D, tay áo mở đối xứng, ranh giới bo tay rõ ràng ở Polo).

- [ ] **Step 1: Sinh ảnh render 3D gốc (Mặt trước & Mặt sau cho Polo và T-Shirt) bằng `image-generator`**
  - Gọi `image-generator` tạo cặp Polo 3D (front & back thẳng góc, tay mở cân đối, bo tay dày rõ đường may tách rời tay áo, cổ đứng chuẩn, 2 nút ngọc trai) và cặp T-Shirt cổ tròn 3D (front & back cùng góc studio trắng sạch trên nền trắng `#FFFFFF`).
- [ ] **Step 2: Chạy script Python `scratch/prepare_3d_renders.py` để tách nền trong suốt sạch viền & cân khung**
  - Dùng `rembg` (hoặc phân tách nền trắng tinh với khử viền sáng + chuẩn hóa khung `1024x1024` / cùng tỉ lệ cho Front & Back của mỗi áo), lưu thẳng vào `public/mockups/ao-polo-3d-front.png`, `ao-polo-3d-back.png`, `ao-thun-3d-front.png`, `ao-thun-3d-back.png`.
- [ ] **Step 3: Kiểm tra trực quan cả 4 ảnh bằng `read_file` và kiểm tra kích thước/alpha bằng Python**
  - Expected: Cả 4 file có nền trong suốt (`alpha=0` ở góc), không mất chi tiết cổ/bo trắng, Form Trước & Sau cân xứng.

---

### Task 2: Tạo mask phân vùng & mask sọc/nút chuẩn xác cho Polo 3D Trước & Sau

**Files:**
- Create: `public/mockups/ao-polo-3d-front-zones.png`
- Create: `public/mockups/ao-polo-3d-front-stripes.png`
- Create: `public/mockups/ao-polo-3d-back-zones.png`
- Create: `public/mockups/ao-polo-3d-back-stripes.png`
- Scratch helper: `scratch/build_polo_3d_masks.py`

**Interfaces:**
- Consumes: `public/mockups/ao-polo-3d-front.png`, `public/mockups/ao-polo-3d-back.png`
- Produces: 4 file mask RGBA với `alpha === 255` mọi pixel:
  - `*-zones.png`: `R` = Cổ áo, `G` = Tay áo, `B` = Bo tay (phủ trọn tới mép ngoài/mép dưới tay áo), vùng thân = `0,0,0`.
  - `*-stripes.png`: `R` = Sọc 1 (viền ngoài cổ & bo tay), `G` = Sọc 2 (sọc song song phía trong), `B` = Nút áo (mặt trước).

- [ ] **Step 1: Xác định đường may cổ, vai-tay, bo tay và tọa độ nút áo trên Polo 3D Trước & Sau**
  - Lập script phân tích độ sáng/độ dốc cạnh kết hợp kiểm tra trực quan để định nghĩa đường chia vùng (`R`/`G`/`B`), đảm bảo vùng `B` (Bo tay) ôm trọn toàn bộ gấu bo tay xuống quá ranh giới `alpha > 0` để không bao giờ lộ viền trắng.
- [ ] **Step 2: Sinh mask 1 sọc & 2 sọc theo đường viền cổ trước/sau và góc bo tay trái/phải**
  - Lưu 4 file mask với kênh `A = 255`.
- [ ] **Step 3: Render kiểm chứng bằng Python mô phỏng đúng thuật toán `shirtColorizer.ts`**
  - Kiểm thử 2 bộ màu khắc nghiệt (Thân trắng + Bo tay/Cổ `#006139` + 2 sọc vàng `#FACC15`; và Thân Navy `#1E3A8A` + Tay trắng + Bo tay đỏ `#DC2626` + Trơn) cho cả Mặt trước & Mặt sau, xuất ra `scratch/verify_polo_3d_front.png` & `scratch/verify_polo_3d_back.png`.
- [ ] **Step 4: Soi kỹ ảnh kiểm chứng bằng `read_file` và chạy assert kích thước + `alpha == 255`**
  - Expected: Không còn bất kỳ viền trắng hở nào ở bo tay trái/phải cả mặt trước lẫn mặt sau; 2 nút áo giữ màu trung tính.

---

### Task 3: Mở rộng catalog `mockupCatalog.ts` và type `ShirtSide` hỗ trợ 2 mặt Trước & Sau

**Files:**
- Modify: `src/pages/mockup-color/mockupCatalog.ts`

**Interfaces:**
- Produces:
  - `export type ShirtSide = 'front' | 'back'`
  - `export type ShirtViewMode = 'front' | 'back' | 'both'`
  - Mở rộng `ShirtMockupItem` thêm: `backImageUrl?: string`, `backZoneMaskUrl?: string`, `backStripeMaskUrl?: string`, `defaultBackLogoSize?: number`, `defaultBackLogoPos?: { x: number; y: number }`
  - Cập nhật `SHIRT_MOCKUP_CATALOG` với 2 mẫu 3D: `tshirt_round_plain` (`Áo Thun Cổ Tròn 3D`) và `polo_colorblock` (`Áo Polo Phối 3D`).

- [ ] **Step 1: Cập nhật interface `ShirtMockupItem` và export `ShirtSide`, `ShirtViewMode` trong `src/pages/mockup-color/mockupCatalog.ts`**
- [ ] **Step 2: Trỏ `SHIRT_MOCKUP_CATALOG` tới các file `*-3d-front*` và `*-3d-back*` trong `public/mockups/`**
- [ ] **Step 3: Chạy `npx tsc --noEmit` để kiểm tra lỗi kiểu dữ liệu**
  - Expected: Thoát mã `0`, không báo lỗi TypeScript.

---

### Task 4: Nâng cấp `MockupColorPage.tsx` hỗ trợ xem Trước / Sau / Song song 2 mặt, Logo độc lập và Xuất PNG

**Files:**
- Modify: `src/pages/MockupColorPage.tsx`

**Interfaces:**
- Consumes: `ShirtSide`, `ShirtViewMode`, `ShirtMockupItem` từ `src/pages/mockup-color/mockupCatalog.ts`, `buildMockupBufferFromImage`, `renderColorizedShirtToCanvas` từ `src/lib/shirtColorizer.ts`.
- Internal state & helpers:
  - `SideLogoConfig`: `{ src: string | null; rawFile: File | null; pos: { x: number; y: number }; size: number; opacity: number }`
  - `activeViewMode: ShirtViewMode` (`'front' | 'back' | 'both'`), `activeEditSide: ShirtSide` (`'front' | 'back'`)
  - `logosBySide: Record<ShirtSide, SideLogoConfig>`
  - `frontBufferRef`, `backBufferRef`, `frontCanvasRef`, `backCanvasRef`
  - Helper `renderSideCompositeToCanvas(shirtCanvas: HTMLCanvasElement, sideLogo: SideLogoConfig): Promise<HTMLCanvasElement>` dùng chung khi xuất 1 mặt hoặc ghép 2 mặt.

- [ ] **Step 1: Tái cấu trúc state phôi/logo sang hỗ trợ 2 mặt (`logosBySide`, `activeViewMode`, `activeEditSide`, dual buffers & dual canvases)**
  - Tự động reset `activeViewMode` về `'front'` nếu phôi đang chọn không có `backImageUrl`.
  - Cập nhật drag/resize/keyboard-nudge để thao tác đúng trên `activeEditSide` và đo khung kích thước từ canvas đang kéo (`frontCanvasRef` hoặc `backCanvasRef`).
- [ ] **Step 2: Cập nhật `useEffect` nạp đồng thời buffer mặt trước + mặt sau và render đồng bộ màu/sọc lên cả hai canvas**
- [ ] **Step 3: Cập nhật Card 3 (Logo) hiển thị tab chọn nhanh mặt đang chỉnh logo (`Logo Mặt trước` / `Logo Mặt sau`) khi phôi có mặt sau**
- [ ] **Step 4: Cập nhật khung Preview bên phải với thanh chuyển `Mặt trước` | `Mặt sau` | `Xem 2 mặt` và render overlay logo cho từng mặt**
- [ ] **Step 5: Cập nhật `buildFinalExportBlob` & tên file tải xuống**
  - Xuất đúng mặt `front`, mặt `back`, hoặc ghép ngang 2 mặt (`Trước` bên trái, `Sau` bên phải trên nền trong suốt) khi ở chế độ `Xem 2 mặt`.
- [ ] **Step 6: Chạy kiểm tra build, kích thước asset và SSR**
  - Run: `npm run build` và Vite SSR check trên `/src/pages/MockupColorPage.tsx`.
  - Expected: `tsc -b && vite build` thoát mã `0`; SSR render không lỗi.
