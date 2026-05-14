# Kế Hoạch Triển Khai: Cập Nhật Đăng Ký Gia Sư Bằng CV

**Nhánh**: `004-fix-register-tutor` | **Ngày**: 2025-10-07 | **Spec**: [spec.md](spec.md)
**Đầu vào**: Bản đặc tả tính năng tại `/specs/004-fix-register-tutor/spec.md`

## Quy Trình Thực Thi (/plan)
```
1. Đọc spec từ đường dẫn đầu vào
   → Nếu không thấy: báo lỗi "Không tìm thấy đặc tả"
2. Hoàn thiện bối cảnh kỹ thuật (soát các nhãn NEEDS CLARIFICATION)
   → Nhận diện loại dự án (mặc định Next.js App Router)
   → Ghi rõ quyết định cấu trúc theo hiến pháp
3. Điền mục Kiểm tra Hiến pháp dựa trên các nguyên tắc hiện hành
4. Đánh giá mục Kiểm tra Hiến pháp
   → Nếu có vi phạm: ghi nhận trong bảng Độ phức tạp
   → Nếu không có giải pháp: dừng với lỗi "Đơn giản hóa trước"
   → Cập nhật tiến độ: Kiểm tra hiến pháp ban đầu
5. Thực hiện Phase 0 → tạo research.md
   → Nếu còn NEEDS CLARIFICATION: báo lỗi "Giải quyết trước khi tiếp tục"
6. Thực hiện Phase 1 → tạo data-model.md, quickstart.md, cập nhật hồ sơ agent (không còn contracts cho preview)
   → Không tạo test tự động (bị cấm)
7. Đánh giá lại mục Kiểm tra Hiến pháp
   → Nếu phát sinh vi phạm: quay lại Phase 1 để chỉnh
   → Cập nhật tiến độ: Kiểm tra hiến pháp sau thiết kế
8. Lập kế hoạch Phase 2 → mô tả cách sinh tasks (không tạo tasks.md)
9. Dừng – sẵn sàng cho lệnh /tasks
```

**Lưu ý**: /plan kết thúc sau bước 8. Các phase tiếp theo do /tasks và quá trình triển khai đảm nhiệm.

## Tóm Tắt
Quy trình đăng ký gia sư trở nên tinh gọn: người dùng đọc hướng dẫn, tải CV, tùy chọn đính kèm chứng chỉ qua nút chuyên dụng rồi gửi. Khi nhấn gửi, hệ thống chỉ chuyển CV tới webhook hiện hữu và tự retry một lần nếu lỗi; chứng chỉ và dữ liệu xác nhận sẽ được chuyển qua kênh backend riêng khi có endpoint. Kế hoạch tận dụng react-hook-form/zod hiện có, mở rộng component upload để xử lý CV và chứng chỉ, cập nhật hook điều phối quy trình và bảo đảm thông điệp tiếng Việt chuẩn.

## Bối Cảnh Kỹ Thuật
**Ngôn ngữ/Phiên bản**: TypeScript 5.x, Next.js 14.2 App Router, React 18  
**Phụ thuộc chính**: react-hook-form, @hookform/resolvers, zod, @tanstack/react-query, axios, date-fns, Tailwind CSS, FileUploadZone nội bộ  
**Lưu trữ**: Không phát sinh lưu trữ mới; chứng chỉ tạm thời giữ ở client và/hoặc gửi qua API phụ khi backend cung cấp  
**Kiểm thử**: Cấm test tự động theo hiến pháp  
**Nền tảng mục tiêu**: Web (Next.js App Router, kết hợp client/server)  
**Loại dự án**: Web – một bề mặt sản phẩm  
**Mục tiêu hiệu năng**: Xử lý tải CV trong vòng 500 ms (sau khi upload hoàn tất); phản hồi gửi webhook trong vòng 5 giây kể cả retry  
**Ràng buộc**: Giới hạn CV 10 MB, chỉ chấp nhận tiếng Việt/Anh, hiển thị copy tiếng Việt, không giới thiệu test tự động  
**Quy mô/Phạm vi**: Cập nhật trang đăng ký gia sư, service gửi webhook, hook điều phối và component upload/chứng chỉ; không chạm các khu vực khác.

## Kiểm Tra Hiến Pháp
*Phải đạt trước Phase 0 và kiểm tra lại sau Phase 1*

- Giới hạn chỉnh sửa trong `src/app/register` và `src/app/apply`, tái sử dụng component ở `src/component`.
- Logic gửi CV nằm trong `src/service/tutor.ts`, hook phối hợp ở `src/hook`, không thêm Redux.
- Kiểu dữ liệu mới đặt trong `src/type/tutor.d.ts`; util/logic bổ sung đặt tại `src/lib` nếu cần.
- Không tạo test tự động; chỉ checklist thủ công.
- Tất cả thông báo, copy, tài liệu đều bằng tiếng Việt có dấu.

## Cấu Trúc Dự Án

### Tài liệu cho tính năng
```
specs/004-fix-register-tutor/
├── plan.md              # Kế hoạch (/plan)
├── research.md          # Phase 0
├── data-model.md        # Phase 1
├── quickstart.md        # Phase 1
├── contracts/           # (giữ để tham chiếu; hiện chỉ còn webhook)
└── tasks.md             # Phase 2 (/tasks tạo)
```

### Thư mục mã nguồn
```
src/
├── app/         # Cây App Router (route, layout, template)
├── component/   # Thành phần UI tái sử dụng
├── common/      # Hằng số, cấu hình, enum tĩnh
├── context/     # Context nhẹ, không chồng lấn Redux
├── hook/        # Custom hook phục vụ UI
├── lib/         # Logic nghiệp vụ dùng lại
├── redux/       # Store, slice, action toàn cục
├── service/     # Client API (axios/fetch wrappers)
├── type/        # Kiểu TypeScript dùng chung
├── util/        # Helper nhỏ, thuần tiện ích
└── styles/      # Style toàn cục, Tailwind mở rộng

providers.tsx    # Lắp ghép provider toàn cục
```

**Quyết định cấu trúc**: Cập nhật route `src/app/register` và `src/app/apply` cho flow một bước; mở rộng form ở `src/component/forms` để xử lý nút chứng chỉ và vùng tải; nâng cấp `src/component/ui/FileUploadZone.tsx` để hỗ trợ chế độ CV + chứng chỉ; đặt helper trong `src/lib/tutor-application.ts`; dùng `src/service/tutor.ts` cho gọi webhook (chỉ gửi CV) và chuẩn bị tích hợp kênh chứng chỉ khi backend cung cấp; cập nhật kiểu tại `src/type/tutor.d.ts`.

## Phase 0: Nghiên Cứu & Outline
1. Làm rõ yêu cầu và giả định:
   - Xác thực cấu hình webhook hiện tại (đường dẫn, headers, retry policy).
   - Thống nhất giới hạn định dạng/kích thước CV & chứng chỉ.
   - Trao đổi với backend về kế hoạch tiếp nhận chứng chỉ/dữ liệu xác nhận qua API hoặc hàng đợi riêng.
2. Nghiên cứu cần ghi trong `research.md`:
   - Kịch bản gửi CV trực tiếp qua webhook (FormData chỉ chứa CV) và xử lý lỗi/ retry.
   - Cách lưu trữ tạm và đồng bộ chứng chỉ khi endpoint chưa sẵn sàng.
   - Thông điệp tiếng Việt nhất quán cho các trạng thái upload/ gửi/ lỗi.
3. Kết luận dưới dạng Quyết định/Lý do/Phương án loại bỏ.

**Kết quả**: `research.md` tổng hợp các quyết định trên.

## Phase 1: Thiết Kế & Hợp Đồng
*Yêu cầu: hoàn tất research.md*

1. Xây dựng `data-model.md`:
   - Thực thể: TutorCvUpload, CertificateAsset, WebhookDeliveryAttempt.
   - Trạng thái gửi, quy tắc giới hạn, cách lưu chứng chỉ tạm thời.
2. Cập nhật `quickstart.md` mô tả quy trình kiểm thử thủ công (upload CV, tùy chọn chứng chỉ, gửi webhook, lỗi mạng...).
3. Chạy `.specify/scripts/bash/update-agent-context.sh codex` để cập nhật hồ sơ agent.
4. (Tùy chọn) giữ lại contract webhook để làm chuẩn payload (chỉ CV).

**Đầu ra**: data-model.md, quickstart.md, cập nhật AGENTS; không tạo test tự động.

## Phase 2: Chiến Lược Sinh Task
*Mô tả, không thực thi trong /plan*

**Chiến lược**:
- Dùng `.specify/templates/tasks-template.md` làm nền.
- Sinh task từ data model (kiểu & validation), service (gửi webhook), hook/component (upload, chứng chỉ, thông báo), quickstart (QA thủ công).
- Bổ sung task cho nút chứng chỉ, danh sách tệp, chuẩn bị kết nối kênh backend riêng.
- Bảo đảm luồng: kiểu → service → hook → UI → copy → tài liệu.

**Thứ tự**:
- Tuân thủ cấm test tự động.
- Hoàn thành cập nhật kiểu trước, sau đó service/hook, tiếp đến UI và copy.
- Đánh dấu [P] cho các task chạm file độc lập.

**Sản lượng dự kiến**: 12–16 task được đánh số rõ ràng.

## Phase 3+: Sau /plan
- **Phase 3**: /tasks tạo tasks.md  
- **Phase 4**: Thực thi theo tasks  
- **Phase 5**: Kiểm chứng thủ công (theo quickstart), đảm bảo không có test tự động

## Theo Dõi Độ Phức Tạp
Chưa dự kiến vi phạm hiến pháp; nếu phát sinh sẽ cập nhật bảng này.

## Theo Dõi Tiến Độ
**Trạng thái phase**:
- [x] Phase 0: Hoàn tất nghiên cứu
- [x] Phase 1: Hoàn tất thiết kế
- [x] Phase 2: Mô tả chiến lược tasks
- [ ] Phase 3: Chưa sinh tasks
- [ ] Phase 4: Chưa triển khai
- [ ] Phase 5: Chưa xác nhận chất lượng

**Cổng kiểm soát**:
- [x] Kiểm tra hiến pháp ban đầu: PASS
- [x] Kiểm tra hiến pháp sau thiết kế: PASS
- [x] Đã xử lý toàn bộ NEEDS CLARIFICATION
- [ ] Có vi phạm hiến pháp cần biện minh: Không

---
*Theo Hiến pháp v1.2.1 – xem `/memory/constitution.md`*
