package com.vn.edufy.application.dto.request.otp;

import com.vn.edufy.common.enums.otp.MailType;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class SendOtpRequestDTO {
    @NotBlank(message = "Email không được để trống")
    @Email(message = "Email không đúng định dạng")
    private String email;
    @NotNull(message = "Loại email là bắt buộc")
    private MailType type;
}
