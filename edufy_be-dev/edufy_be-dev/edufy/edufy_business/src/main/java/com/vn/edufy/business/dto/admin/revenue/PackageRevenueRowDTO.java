package com.vn.edufy.business.dto.admin.revenue;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PackageRevenueRowDTO {
    private String planId;
    private String planName;
    private long purchaseCount;
    private BigDecimal totalRevenue;
    private LocalDateTime lastPurchaseAt;
}
