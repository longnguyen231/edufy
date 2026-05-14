package com.vn.edufy.application.dto.request.admin.contract;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonIgnoreProperties(ignoreUnknown = true)
public class CreateContractRequestDTO {

    @NotBlank(message = "Tiêu đề hợp đồng không được để trống")
    private String title;

    @NotBlank(message = "Mẫu hợp đồng không được để trống")
    private String contractTemplateId;

    @NotBlank(message = "Gia sư không được để trống")
    private String tutorId;

    @NotBlank(message = "Loại hợp đồng không được để trống")
    private String contractType;

    @NotBlank(message = "Thông tin bên ký kết không được để trống")
    private String counterpartyId;

    @NotNull(message = "Ngày bắt đầu không được để trống")
    @FutureOrPresent(message = "Ngày bắt đầu phải từ hiện tại hoặc trong tương lai")
    private OffsetDateTime startDate;

    @NotNull(message = "Ngày kết thúc không được để trống")
    @FutureOrPresent(message = "Ngày kết thúc phải từ hiện tại hoặc trong tương lai")
    private OffsetDateTime endDate;

    @NotNull(message = "Ngày hiệu lực không được để trống")
    @FutureOrPresent(message = "Ngày hiệu lực phải từ hiện tại hoặc trong tương lai")
    private OffsetDateTime effectiveDate;

    @NotNull(message = "Ngày hết hạn không được để trống")
    @FutureOrPresent(message = "Ngày hết hạn phải từ hiện tại hoặc trong tương lai")
    private OffsetDateTime expiresAt;

    @NotNull(message = "Đơn giá hợp đồng không được để trống")
    @DecimalMin(value = "0.0", message = "Đơn giá hợp đồng phải lớn hơn hoặc bằng 0")
    private BigDecimal contractRate;

    @NotBlank(message = "Điều khoản thanh toán không được để trống")
    private String paymentTerm;

    @NotBlank(message = "Tài khoản thanh toán không được để trống")
    private String paymentAccount;

    private String adminNotes;

    private String contentHtml;
}
