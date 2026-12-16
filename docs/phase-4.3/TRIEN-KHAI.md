# Đưa Family Quest lên GitHub và Vercel

Người sở hữu dự án tự thực hiện các bước xuất bản dưới đây. Chưa có URL phát hành trong tài liệu này. Sau khi xuất bản, Vercel phục vụ các tệp tĩnh từ `dist`, trình duyệt gọi Supabase Cloud qua HTTPS. Có thể tắt máy phát triển.

## 1. Kiểm tra và đẩy lên GitHub

Mở PowerShell trong thư mục có `package.json`. Dùng Node.js 22.20 hoặc bản 22 mới hơn. Giữ nguyên kho Git hiện có.

```powershell
git switch phase-4.3-mobile
git status -sb
git log -3 --oneline
git check-ignore .env.local
git ls-files -- ".env*"
git remote -v
npm ci
npm run typecheck
npm test
npm run build
npm run preview -- --host 127.0.0.1
```

Kiểm tra game tại địa chỉ cục bộ Vite in ra. Dừng preview bằng Ctrl+C. Git phải bỏ qua `.env.local` và chỉ liệt kê `.env.example` trong nhóm tệp môi trường. Xem kỹ thay đổi chưa commit trước khi thêm từng tệp bằng `git add -- <tệp>`, kiểm tra `git diff --cached` rồi commit nếu cần. Giữ `package-lock.json`, `supabase/migrations`, `public/licenses` và `public/practice`.

Tạo kho trống trên GitHub, nên chọn Private khi chưa quyết định công khai mã nguồn và đề học. Bỏ chọn khởi tạo README, license và gitignore. Đăng nhập GitHub bằng Git Credential Manager hoặc SSH. Nếu chưa có remote `origin`, thay OWNER và REPO trong lệnh sau bằng tên của bạn.

```powershell
git remote add origin https://github.com/OWNER/REPO.git
git push -u origin phase-4.3-mobile
```

Nếu đã có `origin`, xác nhận đúng kho trước khi dùng riêng lệnh push. Không ghi đè nhánh khác. Với kho có nhánh chính, mở pull request và hợp nhất khi đã duyệt. Với kho trống, kiểm tra nhánh mặc định chứa bản bàn giao. Xem [hướng dẫn GitHub](https://docs.github.com/en/migrations/importing-source-code/using-the-command-line-to-import-source-code/adding-locally-hosted-code-to-github).

## 2. Nhập kho vào Vercel

Tự đăng nhập Vercel, chọn **Add New → Project**, kết nối GitHub và cấp quyền cho kho vừa đẩy. Trong **Import Git Repository**, chọn đúng kho và **Import**. Xác nhận nhánh Production chứa commit mong muốn. Với kho sẵn có, nên hợp nhất vào nhánh Production trước khi phát hành. Xem [triển khai từ Git](https://vercel.com/docs/deployments/git).

## 3. Chọn framework

Đặt **Root Directory** tại thư mục gốc có `package.json`, chọn **Framework Preset → Vite**. Game chạy tại đường dẫn gốc và chuyển cảnh bên trong Phaser. Không cần rewrite cho router, API server hay tệp vercel.json. Xem [Vite trên Vercel](https://vercel.com/docs/frameworks/frontend/vite).

## 4. Khai báo biến môi trường

Trong **Environment Variables**, nhập riêng từng biến cho Production. Chỉ bật Preview nếu muốn bản xem trước kết nối đúng dự án Supabase đó. Nên dùng dự án thử riêng nếu cần ghi dữ liệu thử thường xuyên. Đọc [quản lý biến trên Vercel](https://vercel.com/docs/environment-variables).

| Tên | Giá trị |
| --- | --- |
| `VITE_SUPABASE_URL` | Project URL dạng `https://<project-ref>.supabase.co` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Publishable key bắt đầu bằng `sb_publishable_` |
| `VITE_TURNSTILE_SITE_KEY` | Chỉ điền site key công khai nếu đã cấu hình Cloudflare Turnstile ở Supabase Auth và cho phép tên miền phát hành |

Lấy hai giá trị đầu từ Supabase **Connect** và **Project Settings → API Keys**, hoặc chép từng giá trị từ `.env.local` đã chạy được. Bỏ dấu ngoặc mẫu và dấu nháy. Biến Vite được nhúng vào JavaScript khi build. Tuyệt đối không nhập chuỗi PostgreSQL, mật khẩu, service role, secret key hay token cá nhân. Không tải tệp .env lên GitHub.

## 5. Kiểm tra thiết lập build

| Mục | Giá trị |
| --- | --- |
| Framework | Vite |
| Node.js | 22.x |
| Install Command | `npm ci` |
| Build Command | `npm run build` |
| Output Directory | `dist` |

## 6. Phát hành thủ công

Kiểm tra nhánh, commit, biến Production và thiết lập build, sau đó tự nhấn **Deploy**. Chờ **Ready**, mở URL HTTPS do Vercel cấp. Xem Build Logs nếu có lỗi. Kiểm tra quyền truy cập từ cửa sổ riêng tư trước khi chia sẻ với lớp. Không dùng URL localhost để tạo mã QR.

## 7. Kiểm tra kết nối Supabase

Dự án hiện tại đã nạp SQL. **Không chạy lại bộ SQL khởi tạo trên dữ liệu hiện có.** Chỉ khi tạo dự án mới mới cần xem [hướng dẫn Supabase](../../supabase/README.md). Kiểm tra **Authentication → Sign In / Providers → Allow anonymous sign-ins**, giới hạn đăng nhập theo IP và CAPTCHA theo [tài liệu Supabase](https://supabase.com/docs/guides/auth/auth-anonymous).

Mở game, chọn **Bắt đầu nhiệm vụ**, điền biệt danh rồi chọn **Chơi xếp hạng / Tiếp tục**. Kích hoạt câu hỏi, nộp một viên, tải lại trang và vào lại cùng trình duyệt. Kiểm tra tiến độ. Nếu chỉ thấy luyện tập, kiểm tra hai biến công khai và build lại. Nếu lỗi Auth, xem kết nối, giới hạn IP và cấu hình CAPTCHA. Không chia sẻ ảnh chụp token trong Network.

## 8. Thử điện thoại và máy tính bảng

Mở URL HTTPS trong Chrome Android và Safari iOS, thử cầm dọc rồi xoay ngang. Chọn **Cài đặt → Điều khiển cảm ứng → Tự động**. Thử giữ hướng cùng Nhảy, giữ hướng cùng Lướt, thả từng ngón, nhặt, thả, nộp, gợi ý và tạm dừng. Chuyển ứng dụng và quay lại, kiểm tra nhân vật dừng, nhấn Tiếp tục. Thử thanh địa chỉ đang hiện và ẩn, vùng tai thỏ, âm thanh sau chạm đầu, toàn màn hình nếu có. Đổi đồ họa sang Thấp nếu cần.

## 9. Đối chiếu bảng xếp hạng chung

Dùng một hồ sơ trình duyệt trên máy tính và một trên điện thoại. Chọn hai biệt danh dễ phân biệt. Hoàn thành thật cả 14 câu và qua cổng cuối bằng chế độ xếp hạng trên từng máy. Mở **Bảng xếp hạng** ở cả hai máy, chờ một chu kỳ 20 giây hoặc mở lại. So sánh thứ hạng, điểm và thời gian. Kiểm tra **Lịch sử của bạn** và kỷ lục theo từng danh tính. Lượt luyện tập hoặc bỏ dở không xuất hiện. Không xóa dữ liệu trình duyệt giữa các lần thử.

## 10. Cập nhật và phát hành lại

Kiểm tra cục bộ rồi commit các tệp đã duyệt. Sau khi kết nối Git, Vercel có thể tự tạo deployment khi push. Nếu cần kiểm soát thời điểm phát hành, dùng nhánh làm việc, xem Preview và chỉ hợp nhất vào nhánh Production khi sẵn sàng. Kiểm tra commit của lần build trong **Deployments**. Khi chỉ đổi biến môi trường, lưu biến rồi chọn **Deployments → … → Redeploy** cho commit phù hợp. Xác nhận URL chính trỏ đến bản mới, kiểm tra lại bước 7–9. Nếu gặp lỗi, dùng bản đã kiểm tra trước trong Deployments và kiểm tra tương thích CSDL trước khi khôi phục.
