package com.vn.edufy.application.dto.request.otp;

import com.vn.edufy.common.enums.otp.MailType;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class VerifyOtpRequestDTO {

    @NotBlank(message = "Email is required")
    @Email(message = "Email is invalid")
    private String email;

    @NotBlank(message = "OTP code cannot be blank")
    private String code;

    @NotNull(message = "Mail type cannot be null")
    private MailType type;
}
