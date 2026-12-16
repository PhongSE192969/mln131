# Cài Supabase Cloud cho Family Quest – MLN131

## 1. Xác nhận dự án và chạy SQL

Mở [Supabase Dashboard](https://supabase.com/dashboard/projects), chọn **MLN131** và kiểm tra Project Reference. Data API cần bật cho schema `public`. Giữ `mln131_private` bên ngoài danh sách schema được mở qua API.

Trước khi cài mới, xem các bảng hiện có trong **Table Editor**. Các tên `profiles`, `levels`, `questions`, `answer_options`, `game_sessions`, `player_progress`, `answer_attempts` và `game_results` phải chưa được dùng bởi ứng dụng khác. Migration dùng transaction và sẽ dừng nếu gặp tên đã tồn tại. Nếu đã cài một phần, đối chiếu file đã chạy trước khi tiếp tục.

**Cài mới bằng một file.** Mở [MLN131_FULL.sql](MLN131_FULL.sql), sao chép toàn bộ nội dung vào **SQL Editor** rồi nhấn **Run** một lần. Kết quả mong đợi là `MLN131 OK` với 4 màn, 14 câu hỏi, 42 lựa chọn và 14 đáp án đúng. Nếu có lỗi trong quá trình tạo bảng, hàm hoặc nạp dữ liệu, PostgreSQL sẽ hủy các thay đổi trong giao dịch. Khi cài xong, chuyển sang mục 2. Bỏ qua ba file riêng bên dưới.

**Cài bằng từng file riêng.** Nếu chọn cách này, chạy lần lượt ba file sau trong **SQL Editor** và bỏ qua `MLN131_FULL.sql`.

1. [20261216000100_mln131_schema.sql](migrations/20261216000100_mln131_schema.sql) tạo bảng, khóa, chỉ mục, RLS và quyền đọc.
2. [20261216000200_mln131_rpc.sql](migrations/20261216000200_mln131_rpc.sql) tạo các hàm xếp hạng và cấp quyền thực thi.
3. [seed.sql](seed.sql) nạp bốn cấp và 14 câu thật thuộc phiên bản `mln131-ch7-v1`. Có thể chạy lại file seed để bổ sung hàng còn thiếu mà giữ nguyên hàng có cùng khóa.

Nếu dùng Supabase CLI, khởi tạo cấu hình bằng `supabase init` nếu chưa có, đăng nhập tại máy và dùng `supabase link --project-ref <ref-MLN131>`. Đối chiếu dự án đã liên kết, schema, lịch sử migration và danh sách dự kiến trước khi áp dụng. CLI hiện hành hỗ trợ `supabase db push --remote --dry-run`, rồi `supabase db push --remote` để áp dụng các migration đã xem trước. Một số bản CLI cũ dùng `--linked` thay cho `--remote`. Chạy `seed.sql` riêng trong SQL Editor. Nếu dùng SQL Editor cho migrations thì ghi lại hai phiên bản đã áp dụng để đối chiếu khi chuyển sang CLI. [Tài liệu migration](https://supabase.com/docs/guides/local-development/database-migrations).

`npm run generate:questions` tạo lại seed, file cài đặt `MLN131_FULL.sql` và file luyện tập từ nội dung gốc. Khi phát hành nội dung mới, thêm phiên bản ngân hàng mới, xác nhận đủ 14 câu và chuyển cờ `active` trong cùng transaction. Giữ dữ liệu phiên bản cũ để bảo toàn các phiên và kết quả đã lưu. Frontend hiện sử dụng ID ổn định và phân bố `3/4/3/4` theo cấp.

## 2. Bật Auth và cấu hình CAPTCHA

Trong **Authentication**, bật **Allow anonymous sign-ins**. Người chơi dùng lại phiên Auth đã lưu trên trình duyệt. Xóa dữ liệu trình duyệt hoặc chuyển hồ sơ trình duyệt có thể làm mất quyền truy cập lịch sử cũ. Giới hạn đăng nhập ẩn danh theo IP được xem trong **Authentication → Rate Limits**. Tài liệu Supabase ghi mức mặc định là 30 lần mỗi giờ. Nếu thử cả lớp trên một mạng chung, các máy có thể dùng cùng IP công cộng. [Đăng nhập ẩn danh](https://supabase.com/docs/guides/auth/auth-anonymous).

Nếu bật CAPTCHA, cấu hình Cloudflare Turnstile trong **Authentication → Bot and Abuse Protection**. Đặt Turnstile secret trong Dashboard Supabase, thêm hostname phù hợp ở Turnstile và điền site key công khai vào `VITE_TURNSTILE_SITE_KEY`. Frontend gửi token xác minh khi tạo một danh tính ẩn danh mới. [Tài liệu CAPTCHA](https://supabase.com/docs/guides/auth/auth-captcha).

## 3. Điền cấu hình trên máy Windows

Trong `C:\game mln131`, sao chép mẫu nếu chưa có `.env.local`.

```powershell
Copy-Item .env.example .env.local
```

Điền Project URL từ **Connect** và publishable key (`sb_publishable_…`) từ **Project Settings → API Keys**. Biến `VITE_` được đưa vào frontend. Chỉ dùng key công khai cho frontend. Lưu secret key, service role key và mật khẩu DB trong môi trường quản trị. [Tài liệu về API keys](https://supabase.com/docs/guides/getting-started/api-keys).

```env
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<publishable-key>
VITE_TURNSTILE_SITE_KEY=
```

Lưu file, khởi động lại bằng `npm run dev`, rồi mở <http://localhost:5173>. Khi cấu hình chưa đầy đủ, người chơi vẫn vào được chế độ luyện tập.

## 4. Quan hệ, quyền và quy tắc xếp hạng

```text
auth.users 1 ── 1 profiles 1 ── N game_sessions 1 ── 0..1 game_results
                                      ├── N player_progress
                                      ├── N answer_attempts
                                      └── N mln131_private.hint_requests
levels 1 ── N questions 1 ── 3 answer_options
                └── 1 mln131_private.answer_keys (tham chiếu đáp án đúng)
```

Mỗi phiên cố định một phiên bản câu hỏi. RPC xác thực `auth.uid()`, kiểm tra câu hiện tại và lựa chọn rồi khóa dòng phiên khi chấm. Mọi bảng đều bật RLS. Người chơi chỉ đọc hồ sơ, phiên, tiến độ và kết quả của chính mình. Các vai trò trình duyệt không có quyền ghi điểm hoặc đọc khóa đáp án trực tiếp. Bảng toàn cầu chỉ trả hạng, biệt danh, điểm, thời gian, ngày và cờ nhận diện bản thân. Các hàm cá nhân lấy danh tính từ JWT. [RPC và quyền thực thi](https://supabase.com/docs/guides/database/functions).

Điểm đúng +100, sai −20 và gợi ý −10, trong khoảng 0–1.400. Giới hạn bổ sung gồm 12 phiên mới mỗi giờ trên mỗi danh tính, 100 lần nộp sai và 1,5 giây giữa các lần chấm. Mỗi danh tính có một thành tích tốt nhất, ưu tiên điểm cao hơn, thời gian ngắn hơn rồi ngày giờ hoàn thành sớm hơn. Server đo thời gian từ lúc bắt đầu cấp đầu tới lúc xác minh ở cổng cuối, gồm cả thời gian tạm dừng. Bảng toàn cầu tự tải lại mỗi 20 giây khi tab hiển thị.

## 5. Xác minh trên Cloud và giới hạn

`npm test` kiểm tra bộ SQL trên PostgreSQL nhúng với ba danh tính và vai trò API được mô phỏng. Các kiểm tra gồm RLS, ghi điểm trái phép, tính điểm, nộp và gợi ý lặp, tiến độ, thời gian, phiên chưa hoàn thành và xếp hạng. Test dùng dữ liệu tạm riêng.

Sau khi cài Cloud, mở hai hồ sơ trình duyệt khác nhau, vào xếp hạng với hai biệt danh và xác nhận hai danh tính Auth riêng. Chơi đủ 14 câu từ mỗi hồ sơ và đối chiếu bảng xếp hạng cùng lịch sử. Thử gián đoạn kết nối khi đang nộp viên, sau đó nhấn `E` ở thiết bị để gửi lại cùng mã yêu cầu. **Đồng bộ tiến độ** trong menu tạm dừng mở lại câu máy chủ đang ghi nhận. Có thể về menu để luyện tập trong khi phiên xếp hạng vẫn được lưu trên server.

Server không quan sát việc nhảy hay chở viên đáp án. File luyện tập `practice/questions.json` được tải riêng và người chơi có thể tra đáp án cùng giáo trình ở đó. CAPTCHA và giới hạn tốc độ chỉ giảm lạm dụng. Xem [báo cáo Phase 4.2](../docs/phase-4.2/README.md) về kiểm thử Cloud. Trước khi phát hành, đối chiếu thứ hạng của hai người chơi thật hoặc dùng môi trường thử riêng. Không tạo thành tích giả trên bảng chính thức.
