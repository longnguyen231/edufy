package com.vn.edufy.application.dto.request.feedback;

import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
public class FeedbackModifyRequestDTO {
    @NotBlank(message = "Feedback ID là bắt buộc")
    private String id;

    @NotNull(message = "Số sao là bắt buộc")
    @Min(value = 1, message = "Số sao phải từ 1 đến 5")
    @Max(value = 5, message = "Số sao phải từ 1 đến 5")
    @Digits(integer = 1, fraction = 0, message = "Số sao phải là số nguyên")
    private BigDecimal star;

    @NotBlank(message = "Mã tài khoản học viên là bắt buộc")
    private String studentAccId;

    private String content;
}
