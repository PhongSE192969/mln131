# Family Quest – MLN131 · Phase 4.2

**Bản build chạy được trên máy cục bộ.** Hai lượt luyện tập đã qua đủ bốn màn. Phần còn cần xác nhận trước khi phát hành là kết quả cuối và thứ hạng giữa hai người chơi trên Cloud. Chưa triển khai lên Vercel.

## Mốc khôi phục và phạm vi

Git có hai commit đầu vào, `64dc4a2` và `d91204c`. Commit sau sửa 25 tệp, thêm hoạt ảnh, cảnh, hiệu ứng, giao diện và âm thanh. Không có thay đổi thư viện trong commit này. Lúc bắt đầu, cây làm việc sạch và không thấy AGENTS.md. Nhánh `recovery/phase-4.2-start` giữ nguyên `d91204c`. Công việc nằm trên `phase-4.2-integration`. Xem mốc cũ bằng `git show recovery/phase-4.2-start`. Không cần đặt lại cây làm việc.

## Kết quả chơi thử

| Bản production chạy cục bộ | Đồng hồ luyện tập | Số câu | Điểm | Bằng chứng |
| --- | ---: | ---: | ---: | --- |
| Chrome 1366 × 768 | 4 phút 00 giây | 14/14 | 1.390 | [Kết quả Chrome](chrome-result.png) |
| Edge 1920 × 1080 | 4 phút 33 giây | 14/14 | 1.390 | [Kết quả Edge](edge-result.png) |

Cả hai lượt dùng Playwright, phím và chuột thật của trình duyệt. Bộ kiểm thử đọc vị trí và mã viên từ phiên thử, tự chọn đường đi và biết trước đáp án. Không dịch chuyển nhân vật, chỉnh điểm hay thay đổi đồng hồ. Mỗi câu có khoảng chờ đọc, gồm 2,4 giây khi mở và 3,05 giây sau phản hồi đúng. Thời gian trên là thời gian chủ động trong game. Đây là số đo của kịch bản và chưa đại diện cho tốc độ đọc của sinh viên. Edge đi thêm tuyến phía đông màn 3, kích hoạt điểm an toàn và cố ý rơi xuống vực để kiểm tra hồi sinh. Hai lượt cộng lại đi tới cả 12 vị trí đặt viên.

Các ảnh dưới đây chụp khi chạy qua bốn màn trên Edge. Sau hai lượt, một số chi tiết đã được tinh chỉnh, gồm phông chữ lúc tải, nền HUD, bục kết quả và thông báo khi điểm chạm 0. Bản cuối được kiểm tra lại ở màn đầu, các tùy chọn, khởi động lại và bảng xếp hạng. Không chạy lại cả 14 câu trong trình duyệt sau các tinh chỉnh cuối.

| [1 · Thành phố chuyển mình](level-1.png) | [2 · Phòng thí nghiệm sự sống](level-2.png) |
| --- | --- |
| ![Màn một](level-1.png) | ![Màn hai](level-2.png) |
| [3 · Khu phố kết nối](level-3.png) | [4 · Thành phố tương lai](level-4.png) |
| ![Màn ba](level-3.png) | ![Màn bốn](level-4.png) |

## Sửa lỗi và kiểm tra

- **Điều khiển.** Khắc phục giới hạn vận tốc khiến lướt chỉ nhanh bằng chạy. Đặt vận tốc ngay khi nhấn, cập nhật hướng trước khi lướt, giới hạn một lần trên không. Ghi nhận các lần nhấn ngắn giữa hai khung hình. Chỉ giảm lực nhảy một lần khi thả phím. Giữ cửa sổ nhảy sau khi rời mép bệ 120 ms và bộ đệm 140 ms. Tăng tốc độ chạy lên 350 px/s, lực nhảy lên 780 px/s. Hiệu ứng, hồi chiêu và chuyển động bệ dùng thời gian hoạt động.
- **Bản đồ.** Chỉnh khoảng cách và độ cao bệ, vị trí rào và viên, giữ nền liền cho màn đầu. Sàn dài dùng họa tiết lặp thay vì kéo dãn. Xóa phần sàn trang trí từng che vực. Điều chỉnh vùng va chạm, tư thế mang viên và hướng camera. Thả viên sát thiết bị hoặc cổng vẫn nhặt lại được. Kiểm tra khoảng cách cả khi nộp. Giới hạn điểm 0–1.400, báo mức trừ thực tế.
- **Đồ họa.** Giữ bộ 23 khung hình của nhân vật, cảnh nền nhiều lớp, ánh sáng cộng màu, hiệu ứng cổng và lõi. Phase 4.1 dùng Phaser WebGL/Canvas và texture vẽ bằng mã, không có shader tùy chỉnh riêng. Cao dùng đủ hiệu ứng, Trung bình giảm hạt và tắt vệt lướt, Thấp tắt hạt và quầng sáng tốn chi phí. Kiểm thử đổi mức ngay khi tạm dừng. Các mức dùng chung vật lý.
- **HUD và âm thanh.** Tách bảng câu hỏi, gợi ý, lời giải và trạng thái mang viên. Sửa chữ bị cắt, tiêu đề chồng bảng hỏi, nút phóng quá cỡ. Luôn lưu tùy chọn âm lượng, tắt tiếng và đồ họa khi bộ nhớ trình duyệt cho phép. Dùng một AudioContext sau tương tác, một kênh nhạc, điều khiển âm lượng tổng và dừng nhạc khi thoát cảnh. Trình duyệt ghi nhận 0 context trước tương tác, 1 context sau đó cùng 19 lần tạo bộ dao động và 10 bộ lọc trong mẫu màn đầu. Chưa đánh giá chất lượng nghe qua loa lớp học.
- **Kiểm tra thủ công.** Trên bản xem trước 1280 × 720 đã đọc hướng dẫn, nhập biệt danh, xem chuyển cảnh, kích hoạt máy, mang viên, thả ngay sát máy, nhặt lại, nộp sai và tạm dừng. Không có lỗi console ở lượt này.
- **Tự động.** `npm ci`, `npm run typecheck`, `npm test`, `npm run build` và `git diff --check` đều đạt. Dự án không khai báo lệnh lint. Đã thử toàn màn hình hai chiều, thay đổi thiết lập và tải lại, tạm dừng, tiếp tục và khởi động lại. Khi chặn Supabase và một ảnh WebP, có thể mở luyện tập với ảnh nền dự phòng. Luyện tập cần tải được ứng dụng và tệp câu hỏi từ máy chủ tĩnh.

## Đối chiếu kiến thức

Nguồn tại máy là MLN131.docx, Chương 7, Mục III, các đoạn 147–231 tính từ 0. Tệp chứa chính phần giáo trình này. Không thay đổi mã câu hỏi, lựa chọn, đáp án, lời giải hoặc seed. Không xác minh số trang với một ấn bản in độc lập.

| Màn | Đoạn đối chiếu | Hậu tố ID đáp án đúng theo thứ tự câu |
| --- | --- | --- |
| 1 | 148, 153–162. Quy mô và quan hệ gia đình | a, b, c |
| 2 | 165–170, 173–174, 184, 191. Bốn chức năng | a, b, c, b |
| 3 | 198–199, 206–209. Quyết định và lợi ích giữa các thế hệ | a, b, c |
| 4 | 211–231. Bốn phương hướng xây dựng gia đình | b, a, c, b |

Hậu tố thuộc mã dữ liệu. Các nhãn A, B, C trong game đi theo vị trí ngẫu nhiên. `npm test` đối chiếu nguồn với JSON luyện tập, SQL seed và bản SQL cài mới.

## Supabase và tính toàn vẹn

- **Cloud MLN131.** Hai danh tính độc lập đã trả lời 14/14 qua API trong lần xác minh trước Phase 4.2. Trong Phase 4.2, Chrome dùng một tài khoản ẩn danh mới, khởi tạo phiên, nhận câu hỏi và nộp một viên. Bộ thử cố ý chặn phản hồi sau khi máy chủ đã ghi nhận. Lần gửi lại dùng cùng mã yêu cầu và trả về đúng cùng dữ liệu, gồm một lần sai. Tải lại trang khôi phục đúng phiên. Đã bỏ phiên, mở bảng và lịch sử, không tạo điểm thử. Tài khoản ẩn danh và bản ghi phiên đã bỏ vẫn còn. [Ảnh lỗi kết nối](retry.png).
- **PostgreSQL tạm qua PGlite.** Chạy migration và seed hai lần cho dữ liệu seed. Ba người chơi hoàn thành đủ câu. Kiểm tra quyền đọc, chặn ghi điểm và đọc đáp án, khóa phiên, chống lặp, gợi ý, thời gian, lịch sử, thành tích tốt nhất, phân trang, điểm giảm dần, thời gian tăng dần và thời điểm hoàn tất sớm hơn. Phiên bị bỏ không xếp hạng. Không sửa dữ liệu cũ và không áp dụng migration mới trên Cloud.
- **Giao diện.** [Bảng có 11 người giả lập](leaderboard-fixture.png) chỉ tồn tại trong trình duyệt kiểm thử. Đã kiểm tra top 10, bục ba hạng đầu, đánh dấu bản thân, trang sau và tự tải lại sau 20 giây. Khi quay lại tab hoặc có mạng trở lại, game yêu cầu dữ liệu mới. Dùng truy vấn định kỳ khi bảng đang mở, không phát công khai các hàng kết quả riêng tư.
- **Giới hạn.** Chưa công bố kết quả thử lên bảng thật. Chưa ép token Cloud hết hạn hoặc thử CAPTCHA thật. Máy chủ chấm và kiểm tra thứ tự câu, nhưng không quan sát được chuyển động vật lý. Dữ liệu đáp án luyện tập có thể được người chơi tra cứu. Không sử dụng kết quả như một kỳ thi có giám sát.

## Hiệu năng

Máy thử dùng AMD Radeon Graphics qua ANGLE Direct3D 11. Mẫu 4 giây tại thiết bị đầu màn 1 trên Chrome 1366 × 768, mức Cao. Đo nhịp requestAnimationFrame, thời gian luồng chính qua CDP và kích thước texture theo RGBA. Các con số là từng mẫu, không phải cam kết tốc độ cho toàn màn.

| Chỉ số | Trước | Sau |
| --- | ---: | ---: |
| Bốn ảnh nền | 9.725.849 byte | 1.711.512 byte |
| JS tải đầu, gzip | 499,12 kB | 497,44 kB |
| Thời gian tới menu | 2,58 s | 2,48 s |
| Nhịp khung hình | 89,2 FPS | 144,0 FPS |
| Khoảng cách khung hình p95 | 27,8 ms | 7,0 ms |
| Ước lượng texture RGBA | 33,10 MiB | 33,34 MiB |
| Heap JS tại thời điểm lấy mẫu | 25,74 MiB | 26,31 MiB |

WebP giảm 82,4% số byte của ảnh, kích thước giải mã gần như giữ nguyên. Tách riêng Phaser và Supabase để trình duyệt có thể dùng lại bộ nhớ đệm. Turnstile tải khi cần. Tắt source map công khai. Tái sử dụng bộ phát bụi, dừng tween khi hủy viên, giảm cập nhật HUD trùng, ẩn quầng sáng và nhãn ngoài khung nhìn, bỏ lọc mờ động dưới HUD. Dung lượng thư mục dist khoảng 3,88 MB. Vite vẫn cảnh báo phần Phaser 1.208 kB trước gzip, 332 kB sau gzip.

Mẫu cuối ghi nhận luồng chính bận khoảng 15,1% thời gian. Ba mẫu trong thử nghiệm chuyển mức ở Chrome đạt khoảng 143–144 FPS. Khi chạy đồng thời nhiều tác vụ ở bản trung gian đã có mẫu 45 FPS và 16,5 FPS trong ca mất mạng. Có biến động tải đáng kể. Chưa đo riêng phần trăm sử dụng GPU, VRAM thật, rò bộ nhớ dài hạn hay hiệu năng trên máy chiếu.

## Thư viện và bản quyền

- `npm audit` sau khi cài lại trả 0 cảnh báo đã biết. `npm list --depth=0` không báo lỗi phụ thuộc. Chỉ thêm hai gói Fontsource 5.3.1 cho phông đang dùng, bỏ phụ thuộc mạng Google Fonts. Không cài engine hay thư viện hiệu ứng bổ sung.
- Các gói React, Phaser, Supabase và Turnstile sử dụng MIT. [Thông báo thư viện](../../public/licenses/libraries.txt). Hai phông [Be Vietnam Pro](../../public/licenses/BeVietnamPro.txt) và [Chakra Petch](../../public/licenses/ChakraPetch.txt) dùng SIL OFL 1.1. Lockfile còn có các gói công cụ theo Apache-2.0, ISC, BSD, 0BSD và dữ liệu caniuse-lite theo CC-BY-4.0.
- Theo [hồ sơ tài nguyên](../../public/assets/README.md), bốn nền được tạo riêng cho dự án. Các bản PNG nằm trong artwork. Sprite, gạch, hiệu ứng và âm thanh được tổng hợp tại chỗ. Không phát hiện tệp nhạc hoặc kho hình bên ngoài khác.
- Đã rà các mẫu secret key, JWT, khóa riêng và chuỗi truy cập PostgreSQL trong mã và bundle. Không phát hiện mẫu khớp. Git chỉ theo dõi .env.example trong nhóm tệp môi trường. URL và publishable key được thiết kế để xuất hiện ở client.

## Chạy lại và bàn giao Phase 4.3

Dùng Node 22, cài theo lockfile và giữ cấu hình riêng trong .env.local. Không chạy lại tập lệnh cài mới trên Cloud hiện có.

```powershell
npm ci
npm run typecheck
npm test
npm run build
npm run preview -- --host 127.0.0.1
```

Các lệnh dưới dùng Playwright có sẵn trong môi trường QA, Chrome và Edge đã cài. Nếu Playwright đặt ngoài dự án, trỏ NODE_PATH tới thư mục node_modules của môi trường đó. Mỗi lệnh tự mở máy chủ tạm trên loopback rồi đóng. Script chỉ gắn biến quan sát trong bản JS mà trình duyệt thử nhận, không có biến đó trong bản build.

```powershell
node scripts/browser-qa.mjs full chrome
node scripts/browser-qa.mjs full-edge msedge
node scripts/browser-qa.mjs controls chrome
node scripts/browser-qa.mjs offline chrome
```

Chế độ `cloud` của script tạo một tài khoản ẩn danh và một phiên thử trên dự án chỉ định trong cấu hình, rồi bỏ phiên khi hoàn thành kịch bản. Các bài thử khác dùng luyện tập hoặc dữ liệu giả lập. Tệp ảnh kiểm thử mới nằm trong qa, ngoài Git. Xem [danh sách thay đổi](files.md).

**Đánh giá bàn giao.** Có thể chuyển sang kiểm tra trước phát hành sau khi được duyệt. Phase 4.3 dùng frontend tĩnh Vite, đầu ra dist và Supabase Cloud hiện có. Khai báo VITE_SUPABASE_URL và VITE_SUPABASE_PUBLISHABLE_KEY cho môi trường đích. Chỉ thêm VITE_TURNSTILE_SITE_KEY khi đã bật Turnstile. Kiểm tra hai lượt chơi hợp lệ trên hai hồ sơ độc lập, thứ hạng, lịch sử sau tải lại, giới hạn đăng nhập từ cùng mạng lớp học, âm thanh trên loa và độ mượt trên máy chiếu. Không dùng service role hoặc mật khẩu DB trong frontend. Chưa tạo cấu hình máy chủ thường trực và chưa triển khai.
