# Family Quest – MLN131

Game platformer 2D bằng React, TypeScript, Vite và Phaser 3. Người chơi khám phá bốn khu vực, đọc câu hỏi MLN131, mang viên đáp án về thiết bị đầu cuối và mở cổng chuyển cấp.

- [Hướng dẫn xuất bản lên GitHub và Vercel](docs/phase-4.3/TRIEN-KHAI.md)
- [Kết quả kiểm thử, số đo và giới hạn Phase 4.3](docs/phase-4.3/README.md)
- [Danh sách kiểm tra ngày thuyết trình](docs/phase-4.3/THUYET-TRINH.md)
- [Lịch sử tích hợp Phase 4.2](docs/phase-4.2/README.md)

Game hỗ trợ đăng nhập ẩn danh và xếp hạng online bằng Supabase. Điền URL và publishable key vào `.env.local` theo [mẫu cấu hình](.env.example) và [hướng dẫn cài cho dự án MLN131](supabase/README.md). Chế độ luyện tập dùng được với cấu hình trống.

## Chạy trên Windows

Dùng Node.js 22.20 trở lên trong nhánh 22.x. Tại máy mới, sao chép mẫu nếu chưa có cấu hình rồi điền hai biến công khai của Supabase. Không ghi đè tệp đang dùng.

```powershell
cd "C:\game mln131"
if (!(Test-Path .env.local)) { Copy-Item .env.example .env.local }
npm ci
npm run dev -- --host 127.0.0.1
```

Mở <http://localhost:5173>. Chạy `npm test` để kiểm tra nội dung, luồng nhiệm vụ và quyền cơ sở dữ liệu PostgreSQL trong bộ nhớ. Chạy `npm run build` để tạo bản phát hành trong `dist/` và `npm run preview` để mở bản đó trên máy.

## Điều khiển và tính điểm

Xoay ngang điện thoại. Trong **Cài đặt**, chọn **Điều khiển cảm ứng** tự động, bật hoặc tắt. Có thể sử dụng bàn phím cùng lúc. Chạm vào ô điểm để thu gọn câu hỏi. Khi đứng gần viên sáng, đọc toàn bộ đáp án trên bảng phía trên. Giữ hướng bằng ngón trái và giữ Nhảy bằng ngón phải để lên bệ cao. Nút Lướt có thanh hồi chiêu.

| Bàn phím | Cảm ứng | Thao tác |
| --- | --- | --- |
| A, D hoặc ←, → | Giữ mũi tên | Di chuyển |
| W hoặc Space | Nhảy | Giữ lâu để nhảy cao |
| Shift | Lướt | Lướt theo hướng di chuyển |
| E | Mở câu, Nhặt, Nộp, Tiếp, Qua cổng | Thực hiện hành động theo vị trí |
| Q | Thả | Đặt viên đang mang xuống |
| H | Gợi ý | Dùng một lần mỗi câu |
| Esc | II, sau đó Tiếp tục | Tạm dừng hoặc tiếp tục |

Mở câu tại thiết bị đầu cuối, chọn một trong ba viên trên bản đồ rồi mang về nộp. Đọc giải thích khi đúng, chọn Tiếp rồi mở câu tiếp theo. Nếu sai, tìm và thử lại. Khi đủ câu, đi sang phải tới cổng. Mất tiêu điểm hoặc xoay màn hình khi đang chơi sẽ tạm dừng nếu không có giao dịch đang chờ. Khi mất mạng, thử lại ở thiết bị hoặc chọn Đồng bộ tiến độ trong menu tạm dừng.

Đáp án đúng cộng 100, lần nộp sai trừ 20, gợi ý trừ 10. Điểm được giới hạn trong khoảng 0–1.400. Luyện tập đo thời gian chủ động và có thể khởi động lại cấp. Xếp hạng dùng thời gian máy chủ từ lúc vào cấp đầu đến khi qua cổng cuối, tính cả thời gian tạm dừng.

## Bốn khu vực

| Cấp | Chủ đề Chương 7 | Số câu | Địa hình |
| --- | --- | --- | --- |
| Thành phố chuyển mình | III.1. Sự biến đổi của gia đình Việt Nam | 3 | Mặt đất liên tục và bệ thấp để làm quen với nhảy |
| Phòng thí nghiệm sự sống | III.2. Các chức năng của gia đình | 4 | Rào năng lượng, bệ động và bệ cao |
| Khu phố kết nối | III.3. Các mối quan hệ gia đình | 3 | Tuyến leo tầng, khoảng trống và điểm an toàn |
| Thành phố tương lai | III.4. Phương hướng xây dựng và phát triển gia đình | 4 | Bệ bậc thang và bốn lõi Lò phản ứng Tri thức |

Toàn bộ 14 câu, ba lựa chọn mỗi câu, đáp án, giải thích, gợi ý và dẫn chiếu nằm trong [`src/game/data/questions.ts`](src/game/data/questions.ts). Nội dung dựa trên các mục III.1–III.4 của tài liệu MLN131 người dùng cung cấp.

## Cấu trúc chính

```text
src/
├── components/       Canvas, HUD, biệt danh, cài đặt và bảng xếp hạng
├── lib/              Khởi tạo Supabase và gọi RPC
├── game/
│   ├── data/         Ngân hàng câu hỏi
│   ├── levels/       Bản đồ, điểm đặt viên đáp án, nhạc và tóm tắt từng cấp
│   ├── managers/     Phiên chơi, điểm, thời gian và tiến độ
│   ├── scenes/       Menu, hướng dẫn, chơi, tạm dừng, tóm tắt, kết quả và ôn tập
│   ├── entities/     Điều khiển nhân vật
│   ├── systems/      Tính điểm và kiểm tra khoảng cách tương tác
│   └── types/        Mô hình dữ liệu TypeScript
└── services/         Auth, phiên xếp hạng, câu hỏi, lưu cục bộ và âm thanh
public/               Ảnh nền và dữ liệu luyện tập tải riêng
supabase/             Migrations SQL, seed và hướng dẫn thiết lập
scripts/              Sinh dữ liệu và chạy kiểm thử game, SQL
```

Kết quả luyện tập lưu trên trình duyệt. Chế độ xếp hạng dùng Supabase để chấm, lưu kết quả và chỉ xếp hạng các phiên đã hoàn thành. Mỗi người chơi được tính một thành tích tốt nhất cho ngân hàng câu hỏi hiện hành.

## Kiểm thử và giới hạn

Kiểm thử tự động chạy đủ 14 lượt nộp đúng, thử một lượt nộp sai và làm lại, gợi ý, thả viên, hồi sinh, chống nộp lặp, khởi động lại, chuyển cấp và lưu kết quả. Bài kiểm thử thay đối tượng đồ họa và vật lý Phaser bằng dữ liệu giả lập.

Kiểm tra trước phát hành bằng `npm ci`, `npm run typecheck`, `npm test`, `npm run build` và `npm run preview -- --host 127.0.0.1`. Xem [báo cáo](docs/phase-4.3/README.md) để chạy thử trình duyệt. Game lưu âm lượng, chất lượng và cách điều khiển trên trình duyệt. Máy có cảm ứng ưu tiên Trung bình hoặc Thấp theo khả năng máy. Có thể chủ động chọn Cao.

Thứ hạng dùng điểm giảm dần, thời gian chính thức tăng dần, rồi thời điểm hoàn tất sớm hơn. Bảng chung kiểm tra thay đổi mỗi 20 giây khi đang mở và khi kết nối lại. Đăng nhập ẩn danh gắn với hồ sơ trình duyệt. Luyện tập cần tải được trang và dữ liệu trò chơi, không cần kết nối Supabase. Không có bộ nhớ đệm để mở trang lần đầu khi mất Internet.

Vite cảnh báo chunk Phaser vượt 500 kB. [Nguồn ảnh và âm thanh](public/assets/README.md) · [Giấy phép](public/licenses/) · [Phân quyền và lược đồ Supabase](supabase/README.md).
