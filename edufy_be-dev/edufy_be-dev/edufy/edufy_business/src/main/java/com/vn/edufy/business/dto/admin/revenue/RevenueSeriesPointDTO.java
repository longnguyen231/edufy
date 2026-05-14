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
public class RevenueSeriesPointDTO {
    private String bucket;
    private String label;
    private LocalDate bucketStart;
    private BigDecimal sessionRevenue;
    private BigDecimal subscriptionRevenue;

    public BigDecimal getNetRevenue() {
        return safe(sessionRevenue).add(safe(subscriptionRevenue));
    }

    private BigDecimal safe(BigDecimal value) {
        return value == null ? BigDecimal.ZERO : value;
    }
}
