package com.vn.edufy.application.dto.request.tutor;

import com.vn.edufy.application.validation.AgeRange;
import com.vn.edufy.application.validation.UniqueEmail;
import com.vn.edufy.application.validation.UniquePhone;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;
import java.util.List;

@Getter
@Setter
public class TutorApplicationRequestDTO {
    @NotBlank(message = "Tên không được để trống")
    @Size(min = 2, max = 50, message = "Tên phải có độ dài từ 2 đến 50 ký tự")
    @Pattern(regexp = "^[a-zA-ZÀ-ỹ\\s]+$", message = "Tên không được chứa ký tự đặc biệt hoặc số")
    private String firstName;

    @NotBlank(message = "Họ không được để trống")
    @Size(min = 2, max = 50, message = "Họ phải có độ dài từ 2 đến 50 ký tự")
    @Pattern(regexp = "^[a-zA-ZÀ-ỹ\\s]+$", message = "Họ không được chứa ký tự đặc biệt hoặc số")
    private String lastName;

    @NotNull(message = "Ngày sinh không được để trống")
    @AgeRange(min = 18, message = "Gia sư phải từ 18 tuổi trở lên")
    private LocalDate dateOfBirth;

    @NotBlank(message = "Giới tính không được để trống")
    @Pattern(regexp = "^(?i)(male|female|other)$", message = "Giới tính phải là Nam, Nữ hoặc Khác")
    private String gender;

    @NotBlank(message = "Email không được để trống")
    @Email(message = "Email không đúng định dạng")
    @UniqueEmail()
    private String email;

    @NotBlank(message = "Số điện thoại không được để trống")
    @Pattern(
            regexp = "^(0|\\+84)(3|5|7|8|9)[0-9]{8}$",
            message = "Số điện thoại không đúng định dạng số di động Việt Nam"
    )
    @UniquePhone
    private String phone;

    @NotBlank(message = "Địa chỉ không được để trống")
    @Size(max = 255, message = "Địa chỉ tối đa 255 ký tự")
    private String address;

    @Size(max = 2000, message = "Điểm mạnh không được dài quá 2000 ký tự")
    private String strength;

    @Size(max = 2000, message = "Điểm yếu không được dài quá 2000 ký tự")
    private String weakness;

    @Size(max = 2000, message = "Kinh nghiệm không được dài quá 2000 ký tự")
    private String experience;


    @NotNull
    @Size(min = 1, message = "Phải chọn ít nhất một môn học")
    private List<String> subjectIds;

    private String certificate;

    private List<
            @Size(max = 255, message = "Link chứng chỉ không được dài quá 255 ký tự")
            @Pattern(
                    regexp = "^(https?://).+\\.(pdf|jpg|jpeg|png)$",
                    message = "Chứng chỉ phải là link hợp lệ (PDF, JPG, PNG)"
            )
                    String
            > certificates;
}
