# PLAN.md – Làm lại giao diện Dynamites (branch `ui-redesign`)

Tài liệu này dành cho Claude Code chạy trên máy của Adam (phiên tự động lúc 3h30).
Mockup tham khảo: https://claude.ai/artifact/1FPadEvYuXefU3PxVf6SpM

## Luật bắt buộc
- Chỉ làm trên branch `ui-redesign`. Bước đầu tiên: `git fetch origin && git checkout ui-redesign && git pull`.
- KHÔNG merge, KHÔNG push lên `main`, KHÔNG mở PR. Deploy GitHub Pages chạy từ `main`, nên `main` phải giữ nguyên.
- Không thêm thư viện mới vào `package.json`. Chỉ dùng những gì đã có (Vite, Tailwind 4, Firebase).
- Không sửa `firestore.rules`, `src/scripts/firebase-config.js`, `src/scripts/config.js` (thông tin liên hệ).
- Giữ nguyên các id và class mà JS dùng (danh sách ở cuối file).
- Nếu một lệnh shell bị chặn vì quyền (chạy bằng `--permission-mode acceptEdits`), đừng dừng: ghi lại lệnh đó vào `RESULT.md` và làm tiếp phần sửa file.

## Hướng thiết kế (Adam chốt)
Trắng, cam, đen. Năng lượng, gai góc hơn bản cũ. Bỏ hẳn tông tím/hồng "galaxy" và font serif Cormorant.
- Màu: nền sáng `#F4F2EE`, giấy trắng `#FFFFFF`, đen `#0B0B0B`, cam thương hiệu `#FF5A1F`, cam đậm cho chữ nhỏ trên nền sáng `#C2410C`, xám chữ phụ `#55524D` (trên sáng) / `#B8B4AC` (trên tối).
- Chữ trên nền cam luôn màu đen (tương phản 6.7:1). Không dùng chữ trắng trên cam cho chữ nhỏ.
- Font: Archivo (trục wdth 62–125, wght 100–900) cho tiêu đề, viết hoa; Be Vietnam Pro cho nội dung (có tiếng Việt).
- Chi tiết "gai góc": cạnh section cắt chéo (clip-path), băng chữ chạy nghiêng như băng cảnh báo, viền dày 3px, bóng đổ cứng lệch (không blur), chấm halftone, nhãn dán xoay nghiêng, hover giật nhẹ.
- Tôn trọng `prefers-reduced-motion`: tắt mọi chuyển động.

## Việc đã làm sẵn trên branch (Claude Duet, chưa build thử vì máy cloud chưa cài package)
- `src/css/style.css` viết lại thành MỘT theme duy nhất (token trong `@theme` + `:root`). Đã xoá các lớp v2/v3/galaxy/ombre. Giữ style cho admin, chat, popup thành viên, lịch admin.
- `index.html` dựng lại: header đen + nút "Book the band", hero chữ to + ảnh sân khấu tông cam, băng chữ chạy chéo, lịch diễn dạng danh sách, About, mục mới "Events" (4 loại sự kiện), thành viên, video, gallery, khối liên hệ màu cam, footer.
- `videos.html`, `booking.html`: đã thay header/footer giống trang chủ và font mới; phần thân vẫn dùng class Tailwind cũ, CSS đã phủ lại màu.
- `admin.html`: chỉ đổi font; màu theo token mới.
- `src/scripts/schedule.js`: đổi từ lưới 7 ngày sang danh sách show sắp tới (tối đa 8 show trong 90 ngày, có nhãn Today/Tomorrow và nút "Ask about your date"). Logic Firestore giữ nguyên.
- `src/scripts/members.js`: đổi class tên/vai trò sang `member-name`, `member-role`.
- Bản xem trước (dữ liệu mẫu): https://claude.ai/artifact/7STNVLtB5jdH3YrprGyNTQ

- 18/12: Adam chọn hướng C "Flyer photocopy" (giấy xé, băng dính cam, ảnh thành viên kiểu polaroid, ảnh đen trắng tương phản mạnh). Lớp này nằm ở cuối `style.css`, bật bằng `<body class="theme-flyer">` trên cả 4 trang. Xem 4 phương án: https://claude.ai/artifact/JgYY4YNoNVhUh68EH88gbP (chọn C).

Lưu ý khi sửa CSS: style của site nằm ngoài layer nên sẽ thắng utility Tailwind. Đừng đặt `display` lên phần tử có class `hidden` của Tailwind; dùng class riêng + media query như `.nav-desk`, `.menu-btn`.

## Danh sách việc
1. [ ] `npm ci` rồi `npm run build` (CSS và trang chủ chưa được build thử lần nào). Sửa mọi lỗi build. Build phải xanh trước khi làm tiếp.
2. [ ] `npm run dev`, mở trang chủ ở 390px, 768px, 1440px. Đối chiếu mockup. Sửa chỗ vỡ layout, chữ tràn, nút nhỏ hơn 44px.
3. [ ] Kiểm tra trang chủ với dữ liệu Firestore thật: lịch diễn (danh sách show sắp tới), thành viên, video nổi bật, ảnh thêm từ admin, chữ sửa từ admin (`data-text`).
4. [ ] `videos.html` và `booking.html`: header, footer, font đã thay [x]. Phần thân cũng phải theo phong cách flyer (nền giấy, mép xé `cut-top`, nhãn cam). Còn lại: dựng lại phần thân theo style trang chủ (class `sec`, `sec-ink`, `sec-paper`, `disp`, `sec-title`), bỏ dần class Tailwind cũ như `text-stone-400`, `section-heading`, `italic`.
5. [ ] `admin.html`: chỉ cần đọc được, không vỡ (màu mới, chữ đủ tương phản). Không đổi logic.
6. [ ] Hộp liên hệ (`contactbox.js`), chat (`chat.js`), popup thành viên (`members.js`): kiểm tra hiển thị trên nền mới.
7. [ ] Kiểm tra tương phản chữ (WCAG AA), focus bàn phím thấy rõ, `prefers-reduced-motion`.
8. [ ] (Để sau, chưa làm nếu Adam chưa nói) Nút chuyển VI/EN.
9. [ ] Commit từng bước nhỏ trên `ui-redesign` với thông điệp rõ ràng. Push branch `ui-redesign` (không push main).
10. [ ] Viết `RESULT.md`: đã làm gì, còn gì, lệnh nào bị chặn, ảnh chụp/ghi chú cần Adam xem.

## id và class JS cần giữ
- id: `site-header`, `menuBtn`, `mobileMenu`, `nextShow`, `schWeek`, `schLive`, `schRange`, `memberGrid`, `featuredVideo`, `morePhotos`, `lightbox`, `lbClose`, `lbPrev`, `lbNext`, `lbImg`, `bookingForm`, `formNote`, `sendGmail`, `sendWhatsapp`.
- data: `data-text`, `data-contact`, `data-contact-text`, `data-copy-email`, `data-copy-msg`, `data-full`, `data-alt`, `data-caption`.
- class do JS tạo: `reveal`/`in`, `scrolled`, `hidden`, `is-disabled`, `g-item`, `video-card`, `video-thumb`, `video-caption`, `play-circle`, `card`, `member`, `member-in`, `member-photo`, `member-body`, `member-link`, `mm*`, `contact-box`, `field`, `email-link`, `chat-*`, `sch-*`, `next-pill`, `dot`, `btn`, `btn-solid`, `btn-ghost`, `btn-small`, `eyebrow`, `text-accent`.
