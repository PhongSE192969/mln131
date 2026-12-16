# Báo cáo kiểm thử Family Quest – MLN131

Bản chạy thử là thư mục `dist` do Vite build, phục vụ tạm trên loopback. Mã nguồn trên nhánh `phase-4.3-mobile`. Mốc trước tích hợp là `recovery/phase-4.3-start` tại `8bb4fb7`. Không tìm thấy AGENTS.md trong dự án. Không có bước nào xuất bản lên GitHub hay Vercel.

## Điều khiển và lỗi đã xử lý

- [GameControls](../../src/game/core/controls.ts) theo dõi từng nguồn nhập. Nhả một ngón giữ nguyên những phím và ngón còn lại. Thao tác ngắn được giữ đến khung cập nhật kế tiếp và chỉ xử lý một lần. Phaser nhận phím và nút cảm ứng qua cùng hệ thống.
- [Giao diện nhỏ](../../src/components/CompactHud.tsx) có nút giữ hướng, nhảy, lướt, tương tác theo vị trí, thả, gợi ý, tạm dừng và toàn màn hình khi khả dụng. Nút di chuyển và kỹ năng rộng 52–80 px CSS. Thông báo tiếng Việt hướng dẫn xoay ngang trên điện thoại dọc. Cài đặt có ba lựa chọn Tự động, Bật, Tắt.
- Đã tái hiện lỗi bấm Tiếp tục không phản hồi khi nút cảm ứng biến mất giữa lần chạm. Giới hạn Phaser nhận con trỏ trong canvas, giải phóng ngón khi tháo nút React, khi mất bắt con trỏ, khi hủy chạm và khi rời trang. Tạm dừng khi mất tiêu điểm hoặc xoay màn hình, trừ lúc đang xử lý giao dịch hoặc chuyển cấp.
- Thay bố cục HUD desktop trên màn nhỏ bằng thanh câu hỏi thu gọn, bảng đáp án và phần giải thích cuộn được. Canvas giữ tỷ lệ 16:9 trong vùng an toàn. Hộp thoại co theo vùng hiển thị thực khi bàn phím ảo mở. Chữ hướng dẫn, tóm tắt và kết quả được phóng lớn trên màn cảm ứng.
- Đã xử lý lỗi trong công cụ thử khi thả nhầm ngón, cố bấm lại gợi ý đã ẩn và đi quá tầm nhặt do độ trễ điều khiển. Bộ thử đi bộ trở lại khi quá đích. Không dịch chuyển nhân vật bằng cách ghi vào bộ nhớ game.
- Giữ lực nhảy −780, trọng lực 1.650, lướt 155 ms, hồi 1.100 ms. Bán kính nhặt dưới 100, tương tác thiết bị 130 và cổng 125 đơn vị trong game. Giữ toàn bộ bản đồ, ảnh nền và cơ chế cộng trừ điểm. Không thêm thời gian chờ vào game để kéo dài lượt chơi.

## Kiểm thử thiết bị

| Trình duyệt và môi trường | Chất lượng | Đến menu | FPS mẫu | Khung p95 | Kết quả |
| --- | --- | --- | --- | --- | --- |
| Chrome 1366 × 768, bàn phím | Cao | 4,95 s | 136,2 | 7,3 ms | [14/14, 1.390 điểm, 3 phút 43 giây](images/desktop-result.png) |
| Chrome 844 × 390, DPR 3, điện thoại Android mô phỏng | Thấp | 7,95 s | 111,8 | 14,4 ms | [14/14, 1.390 điểm, 4 phút 09 giây](images/result.png) |
| Edge 1024 × 768, DPR 2, máy tính bảng mô phỏng | Cao | 4,86 s | 85,5 | 21,0 ms | [14/14, 1.390 điểm, 5 phút](images/tablet-result.png) |
| Edge 1920 × 1080, bàn phím | Trung bình | 4,57 s | 97,2 | 20,8 ms | Cài đặt, toàn màn hình, tạm dừng, tiếp tục, khởi động lại, bảng xếp hạng đạt |
| Chrome 1024 × 768, mô phỏng máy chiếu | Cao | 7,57 s | 47,9 | 34,9 ms | Mũi tên, Space và mở câu đầu đạt |
| WebKit Windows 844 × 390, DPR 3, hồ sơ iPhone | Tự động, WebGL | 5,49 s | 3,7 | 361 ms | Mở câu đầu được, hiệu năng thấp |
| WebKit Windows, tắt WebGL trong công cụ thử | Tự động, Canvas | 4,94 s | 2,4 | 550 ms | Ảnh và HUD tải được, hiệu năng thấp |

Lượt Chrome bàn phím được thực hiện trước khi giới hạn sự kiện con trỏ ngoài canvas, với khoảng chờ đọc câu 2,4 giây. Kịch bản hiện tại chờ 3,6 giây. Lượt 3 phút 43 giây nhanh hơn khoảng mục tiêu 4–10 phút.

**Kiểm tra bổ sung**

- Chrome giả lập nhận hai ngón qua giao thức Chrome DevTools, giữ hướng khi nhảy và lướt, thả riêng từng ngón, touchCancel, mất tiêu điểm, xoay dọc, tiếp tục và thu nhỏ còn 667 × 320. Đã lưu tùy chọn bật/tắt, thử ẩn bàn điều khiển và vẫn có thể mở tạm dừng.
- Chặn toàn bộ Supabase và ảnh nền màn 1, thử đăng nhập không thành công, sau đó vào luyện tập, tải được ba viên với ảnh dự phòng. Kiểm tra bố cục bảng xếp hạng trên hai hồ sơ Chrome riêng, 844 × 390 và 1366 × 768. Cả hai hiển thị cùng thứ tự và điểm của ba dòng từ bộ SQL tạm.
- Edge lưu âm lượng qua tải lại, bật/tắt tiếng, đổi Thấp và Cao trong lúc tạm dừng, tái hiện chuyển trang bảng hạng với 11 dòng mẫu và cập nhật sau 20 giây. Mẫu Thấp 64,1 FPS, Cao 71,8 FPS ở các thời điểm có tải khác nhau. Không dùng các số đo này để kết luận mức Cao nhanh hơn.
- Lượt cảm ứng điện thoại có một lần nộp sai ở mức 0, thả và nhặt lại viên, một gợi ý, bốn lần qua cổng, [tóm tắt cấp](images/summary-1.png), [ôn tập](images/review.png) và trở lại kết quả.
- Edge giả lập máy tính bảng đi qua bệ phía đông màn 3, kích hoạt điểm an toàn, rơi và hồi sinh đúng vị trí. Cả hai lượt cảm ứng hoàn thành bằng cử chỉ chạm, trừ thao tác nhập biệt danh bằng công cụ điền văn bản. Không dùng phím vật lý để di chuyển trong hai lượt này.
- Bản cuối bổ sung dọn trạng thái khi trình duyệt phát sự kiện freeze sau các lượt chơi đầy đủ. Đã chạy lại typecheck, npm test, build, mở game trên Chrome và WebKit. Thử mở tab thứ hai và gửi yêu cầu đóng băng bằng CDP, trình duyệt ẩn vẫn báo visible và không phát sự kiện nền. Mô phỏng pagehide đã tạm dừng và tiếp tục thành công. Chưa xác minh chuyển ứng dụng thực tế trên điện thoại hay freeze tự nhiên.
- WebKit Playwright trên Windows dùng thao tác chạm ở menu và để mở câu, con trỏ chuột giữ nút hướng trên HUD. Không kiểm tra đa chạm bằng WebKit. Không có AudioContext trong môi trường này. Cả hai phép đo WebKit rất chậm, chưa xác nhận được Safari iOS. Cần thử hiệu năng, âm thanh và bàn phím ảo trên thiết bị thật. Chưa thử CAPTCHA do cấu hình hiện tại không bật.

Ảnh kiểm thử gồm [xoay ngang](images/portrait.png), [hướng dẫn](images/tutorial.png), [điện thoại nhỏ](images/small.png), [mang viên](images/carry-1.png), [giải thích](images/feedback-1.png), [máy tính bảng](images/level-3.png), [mất phản hồi](images/interrupted.png) và [bảng dùng dữ liệu kiểm thử](images/shared.png).

Các số đo lấy từ máy Windows có AMD Radeon Graphics. Đây là kiểm thử trình duyệt ẩn. Điện thoại và máy tính bảng dùng kích thước, DPR, hồ sơ trình duyệt và chạm mô phỏng. Không có kết quả từ phần cứng Android, iPhone, iPad hay máy chiếu thật. Các lượt chạy có lúc dùng chung tài nguyên. FPS là tần suất callback requestAnimationFrame trong mẫu 4 giây ở màn 1, không đo trực tiếp GPU hay số khung vẽ trên máy thật. Thời gian tải tính từ điều hướng đến khi cảnh menu hoạt động trên localhost, có chi phí công cụ quan sát.

Thời gian hoàn tất lấy từ đồng hồ luyện tập, không gồm thời gian tạm dừng. Bộ thử đọc đáp án từ ngân hàng luyện tập rồi đi tới viên tương ứng, có thời gian chờ đọc. Thứ tự viên được xáo trộn. Thời lượng ngoài lớp học có thể khác. Không suy ra thời gian chính thức của Supabase từ số đo này.

## Học liệu và xếp hạng

Đối chiếu Chương 7, mục III của MLN131.docx do chủ dự án cung cấp. Mục III.1 gồm 3 câu về thay đổi quy mô và tác động, III.2 gồm 4 câu về các chức năng, III.3 gồm 3 câu về quan hệ trong gia đình, III.4 gồm 4 câu về phương hướng xây dựng gia đình. Kiểm tra Git xác nhận dữ liệu câu hỏi, đáp án, seed và SQL không đổi so với mốc trước. Bộ sinh dữ liệu kiểm tra phiên bản luyện tập khớp nguồn.

| Phạm vi | Bằng chứng |
| --- | --- |
| Supabase Cloud thật | Chrome giả lập điện thoại tạo một danh tính ẩn danh và phiên chơi, lấy câu đầu với độ trễ thêm 1,8 giây. Máy chủ nhận một câu sai. Công cụ ngắt phản hồi, giao diện giữ viên. Gửi lại cùng khóa cho kết quả giống hệt và vẫn chỉ có một lần sai. Tải lại khôi phục đúng phiên và tiến độ. Bỏ phiên thử có xác nhận, kiểm tra bảng chung và lịch sử trống của tài khoản thử. |
| Token và mạng | Tiêm một phản hồi HTTP 401 PGRST301 tại trình duyệt. Supabase Auth thật trả 200 khi làm mới token, sau đó tải lại bảng. Đây là lỗi mô phỏng, không chờ token hết hạn tự nhiên. |
| PostgreSQL tạm bằng PGlite | Chạy migrations và seed với ba danh tính mô phỏng. Nộp đủ 14 câu mỗi người, thử sai, gợi ý lặp, yêu cầu trùng và khóa xung đột, phiên bỏ dở, lưu kết quả, đồng hồ máy chủ, kỷ lục và lịch sử. Kiểm tra 1.400, 1.400 và 1.370 điểm. Dùng thời gian giả lập riêng trong CSDL tạm để thử đồng điểm và đồng thời gian. |
| Quy tắc chung | +100 đúng, −20 sai, −10 gợi ý, giới hạn 0–1.400. Chỉ phiên hoàn tất đã xác minh của ngân hàng hiện hành. Mỗi danh tính lấy thành tích tốt nhất. Ưu tiên điểm cao, thời gian ngắn, rồi hoàn thành sớm. Luyện tập chỉ ghi cục bộ. |
| Cập nhật | Một RPC get_leaderboard cho mọi thiết bị. Tải lại mỗi 20 giây khi bảng đang mở và hiển thị, khi có mạng hoặc quay lại tab. Không dùng WebSocket. |

Không tạo điểm thử trên bảng chính thức. Còn cần hai người chơi thật hoàn thành bằng hai thiết bị để nghiệm thu xếp hạng xuyên thiết bị trên URL triển khai.

## Hiệu năng và an toàn

- Phaser AUTO chọn WebGL hoặc Canvas. Giữ vùng vẽ 1.280 × 720 kể cả DPR 3. Ảnh nền WebP tổng 1.711.512 byte. Ước lượng RGBA từ texture nguồn ở màn đầu khoảng 33,34 MiB, chưa tính bộ đệm GPU. Không thêm shader hoặc thư viện ngoài. Máy cảm ứng dùng Thấp khi báo RAM tối đa 4 GB hoặc tối đa 4 luồng CPU, còn lại Trung bình. Máy không cảm ứng mặc định Cao. Lựa chọn thủ công được lưu và ưu tiên.
- Chunk Phaser khoảng 1.208 kB, gzip 332 kB, vượt ngưỡng cảnh báo 500 kB của Vite. JS ứng dụng khoảng 346 kB, gzip 108 kB. Supabase khoảng 229 kB, gzip 60 kB. CSS khoảng 36 kB, gzip 11 kB. Không đo mức tiêu thụ pin hoặc nhiệt độ.
- npm ci cài 148 gói, npm audit báo 0 lỗ hổng đã biết tại thời điểm kiểm tra. Không thấy thư viện trực tiếp thừa. Turnstile chỉ tải khi được cấu hình. Dự án không khai báo script lint riêng. [Nguồn tài nguyên](../../public/assets/README.md) và [giấy phép](../../public/licenses/) gồm hai phông OFL 1.1, các thư viện chính MIT, đồ họa gốc và âm thanh Web Audio.
- Đã kiểm tra RLS và quyền EXECUTE qua migrations và CSDL tạm. Không cho người chơi ghi thẳng điểm, đổi kết quả của người khác, đọc khóa đáp án riêng hoặc thao tác trên phiên người khác. Không kiểm toán cấu hình quản trị từ xa. Tệp luyện tập công khai có đáp án nên đây không phải hệ thống chống gian lận dành cho thi cử.
- Mẫu .env chỉ có chỗ điền. Hai biến công khai trên máy đúng định dạng, Turnstile đang trống. Không phát hiện mật khẩu PostgreSQL, token GitHub, JWT hay khóa sb_secret theo mẫu quét. Không có .env.local trong Git. Các tệp phát sinh của TypeScript chuyển sang bộ nhớ đệm để tránh Vite đọc cấu hình JS cũ.

## Tái hiện kiểm thử

Dùng Node.js 22, Chrome, Edge và môi trường QA có Playwright. Khi Playwright cài riêng, trỏ NODE_PATH tới thư mục node_modules của môi trường đó. Trình duyệt nhận một bản JavaScript được gắn đối tượng quan sát trong lúc thử. Mã phát hành không chứa biến điều khiển QA. Ảnh ghi vào qa theo từng chế độ. Chỉ chạy lệnh cloud-phone khi chấp nhận tạo người dùng ẩn danh và phiên bỏ dở trên dịch vụ được cấu hình.

```powershell
npm ci
npm run typecheck
npm test
npm run build
node scripts/browser-qa.mjs full-desktop-high chrome
node scripts/browser-qa.mjs full-phone-low chrome
node scripts/browser-qa.mjs full-tablet-high msedge
node scripts/browser-qa.mjs interrupt-phone chrome
node scripts/browser-qa.mjs controls msedge
node scripts/browser-qa.mjs projector chrome
node scripts/browser-qa.mjs offline chrome
node scripts/browser-qa.mjs smoke-phone webkit
node scripts/browser-qa.mjs canvas-phone webkit
node scripts/browser-qa.mjs shared-phone chrome
node scripts/browser-qa.mjs shared-desktop chrome
node scripts/browser-qa.mjs background-phone chrome
node scripts/browser-qa.mjs cloud-phone chrome
```

[Triển khai thủ công](TRIEN-KHAI.md) · [Kiểm tra trước buổi học](THUYET-TRINH.md)
