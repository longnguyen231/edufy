package com.vn.edufy.business.dto.admin;

import java.math.BigDecimal;
import java.util.List;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PaymentConsistencyResultDTO {
    private boolean consistent;
    private boolean partiallyRefunded;
    private boolean requiresAttention;
    private BigDecimal totalAmount;
    private BigDecimal paidAmount;
    private BigDecimal refundedAmount;
    private BigDecimal remainingAmount;
    private List<String> issues;
}
