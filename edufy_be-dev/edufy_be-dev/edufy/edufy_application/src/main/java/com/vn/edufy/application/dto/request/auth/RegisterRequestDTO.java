package com.vn.edufy.application.dto.request.auth;

import com.vn.edufy.application.validation.AgeRange;
import com.vn.edufy.application.validation.UniqueEmail;
import com.vn.edufy.application.validation.UniquePhone;
import com.vn.edufy.application.validation.group.StudentRegistrationGroup;
import com.vn.edufy.application.validation.group.TutorRegistrationGroup;
import jakarta.validation.constraints.*;
import lombok.Getter;
import lombok.Setter;

import java.time.Instant;

@Getter
@Setter
public class RegisterRequestDTO {
    @NotBlank(message = "Email không được để trống")
    @Email(message = "Email không đúng định dạng")
    @UniqueEmail(groups = StudentRegistrationGroup.class)
    private String email;

    @NotBlank(message = "Mật khẩu không được để trống")
    @Size(min = 8, max = 64, message = "Mật khẩu phải có độ dài từ 8 đến 64 ký tự")
    @Pattern(
            regexp = "^(?=.*[A-Z])(?=.*[!@#$%^&*(),.?\":{}|<>]).+$",
            message = "Mật khẩu phải có ít nhất 1 chữ in hoa và 1 ký tự đặc biệt"
    )
    private String password;
    @NotBlank(message = "Tên không được để trống")
    @Size(min = 2, max = 50, message = "Tên phải có độ dài từ 2 đến 50 ký tự")
    @Pattern(regexp = "^[a-zA-ZÀ-ỹ\\s]+$", message = "Tên không được chứa ký tự đặc biệt hoặc số")
    private String firstName;
    @NotBlank(message = "Họ không được để trống")
    @Size(min = 2, max = 50, message = "Họ phải có độ dài từ 2 đến 50 ký tự")
    @Pattern(regexp = "^[a-zA-ZÀ-ỹ\\s]+$", message = "Họ không được chứa ký tự đặc biệt hoặc số")
    private String lastName;

    @NotBlank(message = "Số điện thoại không được để trống")
    @Pattern(
            regexp = "^(0|\\+84)(3|5|7|8|9)[0-9]{8}$",
            message = "Số điện thoại không đúng định dạng số di động Việt Nam"
    )
    @UniquePhone(groups = StudentRegistrationGroup.class)
    private String phone;

    @Past(message = "Ngày sinh phải là ngày trong quá khứ")
    @AgeRange(min = 19, message = "Gia sư phải trên 18 tuổi", groups = TutorRegistrationGroup.class)
    @AgeRange(max = 18, message = "Học viên phải 18 tuổi hoặc nhỏ hơn", groups = StudentRegistrationGroup.class)
    private Instant dateOfBirth;
}
