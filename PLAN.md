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

## Việc đã làm sẵn trên branch (Claude Duet)
Xem `git log ui-redesign`. Phần trạng thái từng việc ghi ở mục "Danh sách việc" bên dưới: [x] là đã xong, [ ] là phần của bạn.

## Danh sách việc
1. [ ] `npm ci` rồi `npm run build`. Sửa mọi lỗi build. Build phải xanh trước khi làm tiếp.
2. [ ] `npm run dev`, mở trang chủ ở 390px, 768px, 1440px. Đối chiếu mockup. Sửa chỗ vỡ layout, chữ tràn, nút nhỏ hơn 44px.
3. [ ] Kiểm tra trang chủ với dữ liệu Firestore thật: lịch diễn (danh sách show sắp tới), thành viên, video nổi bật, ảnh thêm từ admin, chữ sửa từ admin (`data-text`).
4. [ ] `videos.html` và `booking.html`: dùng cùng header, footer, màu và font mới như trang chủ. Thay link Google Fonts cũ (Cormorant/Inter) bằng Archivo + Be Vietnam Pro.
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
