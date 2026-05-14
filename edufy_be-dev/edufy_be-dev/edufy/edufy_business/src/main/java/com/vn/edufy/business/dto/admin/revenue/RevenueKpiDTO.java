package com.vn.edufy.business.dto.admin.revenue;

import java.math.BigDecimal;
import java.time.LocalDate;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RevenueKpiDTO {
    private String period;
    private LocalDate from;
    private LocalDate to;
    private BigDecimal sessionRevenue;
    private BigDecimal subscriptionRevenue;
    private BigDecimal netRevenue;
    private long orderCount;
    private long transactionCount;
}
