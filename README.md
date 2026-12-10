# NEXUS-3D Warehouse Twin OS

> **Hệ thống Giám sát Kho Thông minh 3D Thời gian thực (3D Digital Twin), Điều phối Hạm đội AGV bằng Thuật toán A\*, Quản trị Dữ liệu Excel/PDF & Xử lý Xung đột Đa tác tử.**

![React](https://img.shields.io/badge/React-18.2-61DAFB?style=for-the-badge&logo=react&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-R3F%20%2B%20Drei-000000?style=for-the-badge&logo=three.js&logoColor=white)
![Zustand](https://img.shields.io/badge/State-Zustand%204.5-443E38?style=for-the-badge)
![TailwindCSS](https://img.shields.io/badge/UI-Tailwind%20CSS%203.4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Vite](https://img.shields.io/badge/Build-Vite%205.1-646CFF?style=for-the-badge&logo=vite&logoColor=white)

---

## Tổng quan Dự án

**NEXUS-3D Warehouse Twin OS** (`warehouse-3d-dashboard`) là ứng dụng web mô phỏng và giám sát vận hành kho hàng tự động theo mô hình **Digital Twin 3D**, được xây dựng bằng **React**, **React Three Fiber (R3F)**, **Zustand** và **Tailwind CSS** theo phong cách **Light Glassmorphism**.

Hệ thống kết hợp mô phỏng phần cứng 3D thời gian thực (băng chuyền phân loại 4 màu SKU, cánh tay robot 4 bậc tự do giải động học nghịch IK theo quỹ đạo Catmull-Rom, 4 xe AGV tự hành) với bài toán học thuật cốt lõi:

* **CLO2 (Thuật toán & Quản lý dữ liệu mảng):** Mô hình hóa mặt bằng kho bằng ma trận đối tượng 2D ($21 \times 21$), thuật toán tìm đường tối ưu **$A^*$ (Octile Heuristic)** né vật cản động, CRUD kệ hàng, cùng chức năng **Import/Export Excel & PDF**.
* **CLO3 (Phân tích & Xử lý xung đột vị trí / tài nguyên):** Cơ chế khóa nút giao thông **Node Locking (Mutex)** chống va chạm giữa các AGV, kiểm soát tràn sức chứa kệ kho (**Capacity Overflow Prevention**) với tự động định tuyến dự phòng, và Terminal nhật ký sự kiện thời gian thực.

---

## Kiến trúc & Luồng Hoạt động

```mermaid
flowchart LR
    CV["Băng chuyền 4 SKU<br/>(Conveyor.jsx)"] -->|"Hàng tới vị trí gắp (-1.25m)"| ARM["Robot Arm IK + Catmull-Rom<br/>(RobotArm.jsx)"]
    ARM -->|"Phân loại theo màu SKU"| AGV["4 Xe AGV tại Dock D1..D4<br/>(AGV.jsx)"]
    AGV -->|"Đầy tải 4/4 -> Kiểm tra sức chứa"| CAP{"Kệ mục tiêu<br/>còn chỗ?"}
    CAP -->|"Hết chỗ [ERROR]"| REROUTE["Tìm kệ dự phòng cùng SKU<br/>+ Tính lại đường A*"]
    CAP -->|"Còn chỗ"| LOCK["Kiểm tra Mutex Node Locking<br/>(useStore.js)"]
    REROUTE --> LOCK
    LOCK -->|"Ô bị AGV khác khóa [WARNING]"| WAIT["Trạng thái WAITING<br/>Dừng useFrame"]
    LOCK -->|"An toàn [INFO]"| MOVE["Di chuyển từng điểm A*<br/>trong không gian 3D"]
```

### Quy đổi Tọa độ 2D Grid $\leftrightarrow$ 3D World
Hệ tọa độ được đồng bộ toán học giữa sơ đồ 2D ($21 \times 21$ ô, tỉ lệ `1 ô = 1.0 mét`) và không gian 3D R3F (`pathfinding.js`):

* **Tâm bản đồ:** Ô `(10, 10)` tương ứng gốc tọa độ 3D `(0, 0, 0)`.
* **Công thức chuyển đổi:**
  $$x_{3D} = (x_{grid} - 10) \times 1.0, \qquad z_{3D} = (y_{grid} - 10) \times 1.0$$

---

## Tính năng Chính theo Phân hệ

### 1. Realtime Tracking (Giám sát 3D Thời gian thực)
* **Môi trường 3D chuẩn Light Studio:** Chiếu sáng directional + shadow map (`2048x2048`), spotlight khu vực trạm gắp, mặt sàn epoxy công nghiệp và hệ thống giá kệ bao quanh (`WarehouseEnvironment.jsx`).
* **Băng chuyền phân loại 4 SKU (`Conveyor.jsx`):** Sinh hộp hàng ngẫu nhiên theo 4 mã màu (`SKU-RED`, `SKU-BLUE`, `SKU-GREEN`, `SKU-YELLOW`) di chuyển liên tục tới vị trí gắp.
* **Cánh tay Robot Công nghiệp (`RobotArm.jsx`):**
  * Giải động học nghịch **Closed-Form 2-Link + Azimuth IK** (`L1 = 1.2m`, `L2 = 1.05m`, độ cao vai `y0 = 0.77m`).
  * Chuyển động tuần tự theo state machine: xoay mâm $\rightarrow$ vươn khớp gắp $\rightarrow$ kẹp khí nén $\rightarrow$ nhấc an toàn $\rightarrow$ nội suy theo đường cong **Catmull-Rom Spline** $\rightarrow$ thả hàng lên đúng AGV phụ trách.
* **Tương tác Raycasting 3D (`<Html />` Popups):** Nhấp trực tiếp vào Robot Arm hoặc bất kỳ xe AGV nào (qua hitbox vật lý trong suốt) để mở thẻ telemetry nổi ngay trên thiết bị 3D (hiển thị Uptime, nhiệt độ, sản lượng SKU, mức pin, số chuyến, tiến độ).
* **4 Góc nhìn Camera:** Chuyển đổi mượt mà giữa `Isometric`, `Robot Arm`, `AGV Fleet` và `Top-Down`.

### 2. AGV 2D Path Planning (Ma trận đối tượng & Thuật toán $A^*$ - CLO2)
* **Cấu trúc mảng đối tượng 2D:** Mỗi ô trong ma trận $21 \times 21$ là một đối tượng `{ x, y, type, meta }` (`pathfinding.js`).
* **Cơ sở hạ tầng cố định:**
  * `ARM` tại `(8, 10)`
  * Băng chuyền `CV` từ `(2, 10)` đến `(7, 10)`
  * 4 trạm đỗ AGV quanh Robot Arm: `D1 (8, 12)` (Alpha - Đỏ), `D2 (10, 11)` (Beta - Xanh dương), `D3 (10, 9)` (Gamma - Xanh lá), `D4 (8, 8)` (Delta - Vàng)
  * 4 trạm sạc góc `CS`: `(1, 19)`, `(19, 19)`, `(1, 1)`, `(19, 1)`
* **Quản lý Kệ kho Động (CRUD):** Thêm, sửa, xóa kệ lưu trữ (`id`, `x`, `y`, `type`, `sku`, `assignedAGV`, `capacity: { current, max }`), kiểm tra chống đè lên hạ tầng cố định, xem popover metadata trực tiếp trên lưới.
* **Mô phỏng sự cố & Click-to-Route:**
  * Nút **Tạo 3-5 Hàng Rơi** sinh ngẫu nhiên vật cản động trên các lối đi trống.
  * Bật **Click-to-Route**: nhấp vào bất kỳ kệ nào để tự động xác định AGV phụ trách, lấy Dock tương ứng làm điểm đầu, chạy **$A^*$ (Octile Heuristic + chống cắt góc chéo)** và đồng bộ tuyến đường xuống xe AGV 3D.

### 3. Arm Training / Calibration (Hiệu chỉnh Quỹ đạo Robot 3D)
* Ẩn băng chuyền để tập trung hiệu chỉnh trong không gian 3D (`TrainingScene.jsx`).
* Hiển thị 4 AGV ở trạng thái neo tĩnh kèm đường cong quỹ đạo `<Line />`.
* Tùy chỉnh độ cao đỉnh vòm di chuyển (**Arc Peak** từ `1.8m` đến `3.6m`), chỉnh góc khớp thủ công (*Base Pan*, *Shoulder Tilt*, *Elbow Angle*), chạy **Preview Path** và nhấn **Save & Apply** để áp dụng trực tiếp sang chế độ Realtime Tracking.

### 4. Inventory (Quản trị Tồn kho & Import/Export Excel/PDF - CLO2)
Tách biệt nghiệp vụ xử lý tệp tại `src/utils/exportService.js` và giao diện tại `src/views/InventoryView.jsx`:
* **Export to Excel (`.xlsx`):** Dùng **SheetJS (`xlsx`)** xuất file `NEXUS3D_Inventory_Report.xlsx` đầy đủ các cột (`Rack ID`, `SKU Code`, `Category`, `Target AGV`, `Current Capacity`, `Max Capacity`, `Processed Count`, `Status`) với độ rộng cột tối ưu.
* **Export to PDF (`.pdf`):** Dùng **jsPDF + jspdf-autotable** xuất báo cáo `NEXUS3D_Inventory_Report.pdf` gồm banner tiêu đề `#1A365D`, bảng dữ liệu sọc xen kẽ, đánh số trang tự động và **Watermark chìm xoay `-45°`** (`CONFIDENTIAL - HUTECH INTERNAL`).
* **Import Excel Data:** Đọc tệp `.xlsx` / `.xls` bằng `FileReader` + `XLSX.read()`, gọi action `syncInventoryData` trong Zustand để đồng bộ sức chứa kệ, SKU mục tiêu của AGV và dữ liệu 2D/3D.

### 5. Collision Avoidance & Conflict Resolution (Xử lý Xung đột - CLO3)
* **Node Locking (Mutex) trên lưới 2D (`requestGridNodeLock` / `releaseGridNodeLocks`):**
  * AGV khi di chuyển sẽ khóa độc quyền ô lưới hiện tại và ô kế tiếp ngay phía trước (`lockedNodes`).
  * Nếu ô kế tiếp bị xe khác giữ khóa, xe phải chuyển sang trạng thái **`WAITING`**, tạm dừng chuyển động `useFrame`, hiển thị badge cảnh báo trên xe 3D cùng biểu tượng ổ khóa `🔒` trên bản đồ 2D, và tự động chạy tiếp khi nút được giải phóng.
* **Ngăn chặn tràn sức chứa Kệ (`validateAndDispatchAGV`):**
  * Kiểm tra `capacity.current >= capacity.max` trước khi xuất bến.
  * Nếu kệ đích đầy, chặn xuất phát tới kệ đó, tìm kệ trống kế tiếp có cùng mã SKU, tính lại lộ trình $A^*$ và chuyển hướng tự động.
* **Terminal Sự kiện & Nút Mô phỏng Nhanh:** Bảng `ControlsHUD.jsx` cung cấp 2 kịch bản thử nghiệm tức thì (**Kẹt Tuyến (Traffic)** và **Kệ Đầy (Overflow)**), hiển thị trực tiếp log chuẩn hóa `[WARNING]`, `[ERROR]`, `[INFO]`, `[SUCCESS]` trong `EventLog.jsx`.

---

## Công nghệ Sử dụng

| Thành phần | Thư viện / Công cụ | Phiên bản |
| :--- | :--- | :--- |
| **Core Framework** | React + Vite | `18.2.0` / `5.1.6` |
| **3D Engine & Helpers** | Three.js, `@react-three/fiber`, `@react-three/drei` | `0.162.0` / `8.16.0` / `9.102.0` |
| **State Management** | Zustand | `4.5.2` |
| **Styling & Icons** | Tailwind CSS, Lucide React | `3.4.1` / `0.344.0` |
| **Excel Processing** | SheetJS (`xlsx`) | `0.18.5` |
| **PDF Generation** | `jspdf`, `jspdf-autotable` | `4.2.1` / `5.0.9` |

---

## Cấu trúc Thư mục

```text
KTRA_CUOIKY/
├── index.html                        # Entry HTML & cấu hình font Plus Jakarta Sans / JetBrains Mono
├── package.json                      # Danh sách thư viện và script Vite
├── tailwind.config.js                # Cấu hình Tailwind CSS
├── postcss.config.js                 # Cấu hình PostCSS
├── vite.config.js                    # Cấu hình Vite (port 5173)
├── .gitignore                        # Quy tắc loại trừ node_modules, dist, logs và file export tạm
├── README.md                         # Tài liệu hướng dẫn dự án
└── src/
    ├── main.jsx                      # Mount React root
    ├── App.jsx                       # Điều hướng các tab & AnalyticsView
    ├── index.css                     # Styles Light Glassmorphism & scrollbar
    ├── store/
    │   └── useStore.js               # Zustand store trung tâm (Telemetry, Trajectories, Grid CRUD, A*, CLO3 Mutex)
    ├── utils/
    │   ├── pathfinding.js            # Ma trận đối tượng 21x21, hạ tầng cố định & thuật toán A* Octile
    │   └── exportService.js          # Dịch vụ xuất Excel (.xlsx), PDF (.pdf + Watermark) & đọc Excel
    ├── layout/
    │   ├── Sidebar.jsx               # Thanh điều hướng 5 phân hệ & trạng thái mạng/cảm biến
    │   └── HUD.jsx                   # Lớp phủ kính mờ hiển thị KPI thời gian thực trên Canvas 3D
    ├── scene/
    │   ├── Scene.jsx                 # Canvas 3D chính & CameraController (4 preset góc nhìn)
    │   ├── WarehouseEnvironment.jsx  # Hệ thống ánh sáng, sàn epoxy & giá kệ 3D xung quanh
    │   ├── Conveyor.jsx              # Băng chuyền sinh và đẩy hộp hàng 4 màu SKU
    │   ├── RobotArm.jsx              # Robot Arm IK 2-Link + bám quỹ đạo Catmull-Rom + popup <Html />
    │   ├── AGV.jsx                   # Đội 4 xe AGV bám waypoint A*, khóa Mutex CLO3 & popup <Html />
    │   └── TrainingScene.jsx         # Môi trường hiệu chỉnh quỹ đạo spline và góc khớp Robot Arm
    ├── components/
    │   ├── AGV2DMap.jsx              # Bản đồ lưới 21x21 tương tác, popover kệ & hiển thị ô khóa Mutex
    │   ├── PathPlanningPanel.jsx     # Bảng điều khiển Click-to-Route, sự cố hàng rơi & CRUD kệ kho
    │   ├── ControlsHUD.jsx           # Bảng điều khiển nhanh AGV, camera, băng chuyền & test xung đột CLO3
    │   ├── EventLog.jsx              # Terminal log real-time phân loại [ERROR], [WARNING], [INFO], [SUCCESS]
    │   └── MetricCard.jsx            # Thẻ KPI chuẩn Glassmorphism
    └── views/
        ├── PathPlanningView.jsx      # Khung chia 2 cột cho tab AGV 2D Path Planning
        └── InventoryView.jsx         # Giao diện tab Inventory + Data Management Hub (Excel/PDF)
```

---

## Hướng dẫn Cài đặt & Chạy Dự án

### Yêu cầu môi trường
* **Node.js** `>= 18.x`
* **npm** `>= 9.x`

### Các bước thực hiện

```bash
# 1. Cài đặt các thư viện phụ thuộc
npm install

# 2. Khởi chạy máy chủ phát triển (mặc định http://localhost:5173)
npm run dev

# 3. Biên dịch bản production (kiểm tra build)
npm run build

# 4. Xem trước bản build production
npm run preview
```

---

## Kịch bản Kiểm thử Nhanh trên Giao diện

1. **Kiểm tra Raycasting & Phân loại 3D (`Realtime Tracking`):**
   * Chờ Robot Arm gắp các hộp màu từ băng chuyền sang 4 AGV; nhấp trực tiếp lên thân xe AGV hoặc Robot Arm để xem thông số telemetry real-time.
2. **Kiểm tra Xung đột CLO3 (`Realtime Tracking`):**
   * Nhấn **Kẹt Tuyến (Traffic)** trên HUD để quan sát `AGV Beta` dừng lại ở trạng thái `WAITING` tại nút `[10, 11]` (`[WARNING]`) và tự động đi tiếp sau khi giải phóng (`[INFO]`).
   * Nhấn **Kệ Đầy (Overflow)** để ép đầy kệ `R-RED-01` (`50/50`), quan sát hệ thống báo `[ERROR]` và tự động chuyển hướng `AGV Alpha` sang `R-RED-02`.
3. **Kiểm tra Tìm đường $A^*$ (`AGV 2D Path Planning`):**
   * Nhấn **Tạo 3-5 Hàng Rơi**, sau đó bật **Click-to-Route** và nhấp vào bất kỳ kệ hàng nào trên lưới để xem $A^*$ tự động né chướng ngại vật.
4. **Kiểm tra Xuất/Nhập Báo cáo (`Inventory`):**
   * Nhấn **Export to Excel** hoặc **Export to PDF** để tải báo cáo có dấu chìm watermark, chỉnh sửa số liệu trong file Excel và nạp lại bằng **Import Excel Data**.

---

## Ghi chú Đẩy mã nguồn lên Git

Dự án đã cấu hình sẵn `.gitignore` để loại trừ `node_modules/`, `dist/` và các tệp báo cáo xuất thử. Để đẩy lên repository từ xa (GitHub / GitLab):

```bash
git remote add origin <URL_REPOSITORY_CUA_BAN>
git push -u origin main
```
