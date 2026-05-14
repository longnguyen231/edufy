package com.vn.edufy.application.dto.request.admin.contract;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.Set;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonIgnoreProperties(ignoreUnknown = true)
public class AdminContractUpdateRequestDTO {

    @NotBlank(message = "Tiêu đề hợp đồng không được để trống")
    private String title;

    @NotBlank(message = "Thông tin bên ký kết không được để trống")
    private String counterpartyId;

    @NotNull(message = "Đơn giá hợp đồng không được để trống")
    @DecimalMin(value = "0.0", message = "Đơn giá hợp đồng phải lớn hơn hoặc bằng 0")
    private BigDecimal contractRate;

    @NotBlank(message = "Điều khoản thanh toán không được để trống")
    private String paymentTerm;

    @NotBlank(message = "Tài khoản thanh toán không được để trống")
    private String paymentAccount;

    @NotNull(message = "Ngày hiệu lực không được để trống")
    @FutureOrPresent(message = "Ngày hiệu lực phải từ hiện tại hoặc trong tương lai")
    private OffsetDateTime effectiveDate;

    @NotNull(message = "Ngày bắt đầu không được để trống")
    @FutureOrPresent(message = "Ngày bắt đầu phải từ hiện tại hoặc trong tương lai")
    private OffsetDateTime startDate;

    @NotNull(message = "Ngày kết thúc không được để trống")
    @FutureOrPresent(message = "Ngày kết thúc phải từ hiện tại hoặc trong tương lai")
    private OffsetDateTime endDate;

    private OffsetDateTime expiresAt;

    @Size(max = 10)
    private Set<String> tagIds;

    private String adminNotes;
}
