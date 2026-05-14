# Phase 1 Data Model: Đổi mới trang đăng ký tiếng Việt

## Entity: RegistrationForm
| Field | Type | Requirements | Notes |
|-------|------|--------------|-------|
| email | string | Bắt buộc, định dạng email chuẩn, lower-case khi gửi | Trim khoảng trắng, regex email thủ công |
| password | string | Bắt buộc, ≥8 ký tự, gồm chữ hoa, chữ thường, số, ký tự đặc biệt | Thông báo lỗi tiếng Việt chính xác |
| confirmPassword | string | Bắt buộc, phải khớp `password` | Hiển thị lỗi "Mật khẩu và xác nhận không khớp" |
| lastName | string | Bắt buộc, 1-100 ký tự, chỉ chữ cái + dấu hợp lệ | Gán nhãn "Họ" |
| firstName | string | Bắt buộc, 1-100 ký tự | Gán nhãn "Tên" |
| phone | string | Bắt buộc, khớp regex `(\+84|0)([3|5|7|8|9]\d{8})` | Khi dùng +84 phải bỏ số 0 dẫn |
| dateOfBirth | string (ISO date) | Bắt buộc, định dạng `yyyy-MM-dd`, tuổi 6–18 | Sử dụng helper tính tuổi theo ngày hiện tại |

## Derived Type: RegisterPayload
| Field | Source | Transform |
|-------|--------|-----------|
| email | `RegistrationForm.email` | `email.trim().toLowerCase()` |
| password | `RegistrationForm.password` | Không đổi |
| firstName | `RegistrationForm.firstName` | `firstName.trim()` |
| lastName | `RegistrationForm.lastName` | `lastName.trim()` |
| phoneNumber | `RegistrationForm.phone` | Nếu bắt đầu bằng `0` → thay bằng `+84`; nếu đã có `+84` giữ nguyên |
| dateOfBirth | `RegistrationForm.dateOfBirth` | Chuẩn hóa `YYYY-MM-DD` |

## Form State Transitions
1. **Initial**: Tất cả trường rỗng, placeholder tiếng Việt nhắc nhập đúng định dạng.
2. **Editing**: Người dùng nhập dữ liệu → custom resolver của `react-hook-form` chạy validate thủ công, lỗi hiển thị dưới trường tương ứng (text tiếng Việt).
3. **Submitting**: `react-hook-form` gọi `handleSubmit` → `useMutation` gọi `registerUser(payload)` và hiển thị trạng thái loading trên nút.
4. **Success**: Mutation trả về 2xx → hiển thị banner/snackbar thành công + điều hướng/nút "Đăng nhập".
5. **Failure**: Mutation lỗi (4xx/5xx) → map `error.response?.data.message` sang thông báo tiếng Việt; nếu lỗi mạng hiển thị "Không thể kết nối...".

## Supporting Helpers
- `normalizeVietnamPhone(phone: string): string` – chuyển đổi số điện thoại theo quy tắc nêu trên.
- `isValidStudentAge(date: string): boolean` – tính tuổi từ ngày sinh; trả true khi tuổi nằm trong [6, 18].
