package com.vn.edufy.application.dto.request.admin.contract;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.FutureOrPresent;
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
public class RenewContractRequestDTO {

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

    @DecimalMin(value = "0.0", message = "Đơn giá hợp đồng phải lớn hơn hoặc bằng 0")
    private BigDecimal contractRate;

    private String paymentTerm;

    private String paymentAccount;

    private String titleOverride;

    private String contractTypeOverride;

    private String counterpartyOverride;

    private String contractTemplateOverride;

    private String adminNotes;

    private String contentHtml;
}
