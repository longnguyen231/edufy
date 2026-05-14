package com.vn.edufy.application.dto.response.token;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RefreshTokenRequestDTO {
    @NotBlank(message = "Refresh Token không được để trống")
    @Size(min = 50, max = 2048, message = "Refresh Token phải có độ dài từ 50 đến 2048 ký tự")
    @Pattern(
            regexp = "^[A-Za-z0-9._\\-]+$",
            message = "Refresh Token chỉ được chứa chữ, số, dấu chấm (.), gạch ngang (-), hoặc gạch dưới (_)"
    )
    private String refreshToken;
}
