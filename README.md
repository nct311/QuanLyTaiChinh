# Sổ Thu Chi — Ứng dụng Quản Lý Chi Tiêu Cá Nhân (iOS / Expo)

Ứng dụng di động ghi chép thu chi cá nhân trên iOS được xây dựng bằng **React Native (Expo + TypeScript)**, tập trung vào trải nghiệm ghi chép nhanh gọn, trực quan và lưu trữ hoàn toàn trên thiết bị (`AsyncStorage`), không cần kết nối thanh toán hay ngân hàng thật.

## Tính năng chính

- **Số dư & Nạp tiền mô phỏng**: Hiển thị số dư khả dụng, tổng nạp mô phỏng, tổng thu và tổng chi. Hỗ trợ nạp thêm tiền ảo theo các mệnh giá nhanh (`+500K`, `+1 Triệu`, `+5 Triệu`...) hoặc số tiền tùy chọn để làm vốn ghi chép.
- **Ghi chép Thu / Chi chi tiết theo ngày**:
  - Ghi rõ **ngày nào** (chọn nhanh *Hôm nay*, *Hôm qua*, *Hôm kia* hoặc chọn ngày bất kỳ trên lịch tháng tiếng Việt).
  - Ghi rõ **về cái gì** (nội dung chi tiết từng khoản thu/chi).
  - Chỉnh sửa hoặc xóa từng ghi chép dễ dàng khi chạm vào giao dịch.
- **Danh mục kèm Icon & Màu sắc**:
  - Tích hợp sẵn các nhóm danh mục phổ biến cho Chi tiêu (*Ăn uống, Di chuyển, Mua sắm, Hóa đơn & Nhà, Cà phê & Bạn bè, Sức khỏe, Giải trí, Học tập...*) và Khoản thu (*Tiền lương, Tiền thưởng, Kinh doanh / Job ngoài, Đầu tư & Lãi...*).
  - Cho phép **tự tạo thêm danh mục mới** với biểu tượng và màu sắc riêng ngay trong màn hình thêm ghi chép.
  - Màn hình **Danh mục** thống kê tỷ lệ phần trăm từng nhóm thu/chi trực quan.

## Cách chạy trên iPhone (không cần máy Mac)

1. Tải ứng dụng **Expo Go** từ App Store trên iPhone.
2. Trên máy tính cùng mạng Wi-Fi (hoặc dùng chế độ `--tunnel`), chạy:
   ```bash
   npm install
   npx expo start
   ```
   *(Nếu mạng khác nhau, dùng `npx expo start --tunnel`)*
3. Dùng Camera của iPhone quét mã QR hiển thị trên terminal để mở ứng dụng trực tiếp trong **Expo Go**.

## Chạy bản xem thử trên trình duyệt Web

```bash
npm run web
```
