# Family Quest – MLN131

Game platformer 2D bằng React, TypeScript, Vite và Phaser 3. Người chơi khám phá bốn khu vực, đọc câu hỏi MLN131, mang viên đáp án về thiết bị đầu cuối và mở cổng chuyển cấp.

[Báo cáo Phase 4.2 và bàn giao Phase 4.3](docs/phase-4.2/README.md) gồm kết quả chơi thử, ảnh bốn màn, số đo hiệu năng và giới hạn kiểm thử.

Game hỗ trợ đăng nhập ẩn danh và xếp hạng online bằng Supabase. Điền URL và publishable key vào `.env.local` theo [mẫu cấu hình](.env.example) và [hướng dẫn cài cho dự án MLN131](supabase/README.md). Chế độ luyện tập dùng được với cấu hình trống.

## Chạy trên Windows

Cần Node.js 22 trở lên.

```powershell
cd "C:\game mln131"
npm ci
npm run dev
```

Mở <http://localhost:5173>. Chạy `npm test` để kiểm tra nội dung, luồng nhiệm vụ và quyền cơ sở dữ liệu PostgreSQL trong bộ nhớ. Chạy `npm run build` để tạo bản phát hành trong `dist/` và `npm run preview` để mở bản đó trên máy.

## Điều khiển và tính điểm

| Phím | Thao tác |
| --- | --- |
| `A`/`D` hoặc `←`/`→` | Di chuyển |
| `W` hoặc `Space` | Nhảy. Giữ phím để lên cao hơn. |
| `Shift` | Lướt nhanh |
| `E` | Mở câu hỏi, lấy viên đáp án, nộp, đọc xong phần giải thích hoặc vào cổng |
| `Q` | Thả viên đang mang |
| `H` | Dùng gợi ý một lần cho mỗi câu |
| `Esc` | Tạm dừng |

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

Hai lượt tự động qua đủ 14 câu trên bản production cục bộ mất 4 phút trên Chrome và 4 phút 33 giây trên Edge theo đồng hồ luyện tập. Kịch bản biết đáp án trước và có khoảng chờ đọc, nên thời gian thực tế của sinh viên có thể khác. Mở Cài đặt để chọn Cao, Trung bình hoặc Thấp. Game lưu tùy chọn trên trình duyệt.

Game dùng bàn phím. Vite có thể cảnh báo bundle Phaser vượt 500 kB. [Nguồn ảnh và âm thanh](public/assets/README.md).
