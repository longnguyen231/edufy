package com.vn.edufy.application.dto.request.tutor;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

import java.time.Instant;

@Getter
@Setter
public class EditTutorRequestDTO {
    @NotBlank(message = "First name không được để trống")
    @Size(max = 50, message = "First name không được dài quá 50 ký tự")
    @Pattern(regexp = "^[\\p{L}\\s'-]+$", message = "First name không được chứa ký tự đặc biệt hoặc số")
    private String firstName;

    @NotBlank(message = "Last name không được để trống")
    @Size(max = 50, message = "Last name không được dài quá 50 ký tự")
    @Pattern(regexp = "^[\\p{L}\\s'-]+$", message = "Last name không được chứa ký tự đặc biệt hoặc số")
    private String lastName;

    @Size(max = 255, message = "Link ảnh avatar không được dài quá 255 ký tự")
    @Pattern(
            regexp = "^(https?:\\/\\/).+\\.(jpg|jpeg|png|gif|webp)$",
            message = "Avatar phải là link ảnh hợp lệ (jpg, jpeg, png, gif, webp)"
    )
    private String avatar;

    @Pattern(
            regexp = "^(\\+?84|0)(3|5|7|8|9)\\d{8}$",
            message = "Số điện thoại không hợp lệ"
    )
    private String phoneNumber;

    @Past(message = "Ngày sinh phải là một ngày trong quá khứ")
    private Instant dateOfBirth;

    @Size(max = 255, message = "Địa chỉ không được dài quá 255 ký tự")
    private String address;

    @Size(max = 500, message = "Mô tả không được dài quá 500 ký tự")
    private String description;

    private Integer gender;

    @Size(max = 2000, message = "Điểm mạnh không được dài quá 2000 ký tự")
    private String strength;

    @Size(max = 2000, message = "Điểm yếu không được dài quá 2000 ký tự")
    private String weakness;

    @Size(max = 2000, message = "Kinh nghiệm không được dài quá 2000 ký tự")
    private String experience;
}
