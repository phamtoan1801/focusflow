# FocusFlow

Ứng dụng web hỗ trợ học tập tập trung bằng **React + Vite + TypeScript**, giao diện tiếng Việt, ưu tiên màn hình iPhone (`390×844`) theo phong cách **Apple Human Interface Guidelines (HIG)**.

## Link trực tuyến
- **GitHub Pages:** https://phamtoan1801.github.io/focusflow/
- **Netlify:** https://focusflow-app-awao.netlify.app/

## Tính năng chính
1. **Hôm nay**
   - Thêm việc học nhanh kèm số phiên Pomodoro dự kiến.
   - Vuốt sang phải để hoàn thành / mở lại, vuốt sang trái để xóa kèm toast **Hoàn tác** (ngăn xếp Undo đa bước, hỗ trợ `Ctrl/Cmd+Z`).
   - Chạm để mở Bottom Sheet chỉnh sửa tên việc, nhãn môn học và số phiên (iOS Stepper); nhấn giữ hoặc chuột phải để mở Context Menu có bản xem trước nổi.
2. **Tập trung**
   - Đồng hồ Pomodoro 60 vạch chia độ (`25/5`, `50/10`, `15/3 phút`) với vòng tròn tiến độ chạy chính xác theo timestamp.
   - Chọn việc học liên kết qua Bottom Sheet có grabber kéo/chạm đổi kích thước.
   - **Mini-Focus Accessory** (Liquid Glass) nổi trên thanh tab hoặc neo gọn ở sidebar khi chuyển tab lúc đồng hồ đang chạy.
3. **Thống kê**
   - Biểu đồ cột 7 ngày kiểu Apple Health với trục Y bên phải, đường mục tiêu nét đứt, dấu tick xanh và kéo ngang (scrub) xem chi tiết từng ngày.
   - Tùy chỉnh mục tiêu phút/ngày lưu cục bộ trong `localStorage`.

## Giao diện & Trợ năng
- Font hệ thống, icon SVG nội tuyến (không tải CDN hay font ngoài).
- Tự động hỗ trợ **Sáng / Tối** theo hệ thống (`prefers-color-scheme`), **giảm trong suốt** (`prefers-reduced-transparency`), **tăng tương phản** (`prefers-contrast: more`), và **giảm chuyển động** (`prefers-reduced-motion`).
- Thanh tab **Liquid Glass** nổi phía dưới trên di động, tự động chuyển thành sidebar bên trái từ `900px`.

## Chạy cục bộ
```bash
npm install
npm run dev
```

Build bản production:
```bash
npm run build
```

---
*Phát triển bởi Lưu Phạm Toàn*
