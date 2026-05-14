package com.vn.edufy.business.dto.admin.revenue;

import java.math.BigDecimal;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RevenueTotalsDTO {
    private BigDecimal sessionRevenue;
    private BigDecimal subscriptionRevenue;
    private long orderCount;
    private long transactionCount;
}
