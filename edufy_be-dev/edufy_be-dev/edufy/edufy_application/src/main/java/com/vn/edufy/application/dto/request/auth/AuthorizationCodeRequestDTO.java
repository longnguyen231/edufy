package com.vn.edufy.application.dto.request.auth;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class AuthorizationCodeRequestDTO {
    @NotBlank(message = "Authorization Code không được để trống")
    @Size(min = 20, max = 512, message = "Authorization Code phải có độ dài từ 20 đến 512 ký tự")
    @Pattern(
            regexp = "^[A-Za-z0-9._\\-]+$",
            message = "Authorization Code chỉ được chứa chữ, số, dấu chấm (.), gạch ngang (-), hoặc gạch dưới (_)"
    )
    private String authorizationCode;
}
