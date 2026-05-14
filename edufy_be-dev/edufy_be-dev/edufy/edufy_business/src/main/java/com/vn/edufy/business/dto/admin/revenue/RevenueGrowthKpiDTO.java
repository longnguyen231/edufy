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
public class RevenueGrowthKpiDTO {
    private String label;
    private String bucket;
    private BigDecimal value;
    private BigDecimal delta;
    private BigDecimal deltaRate;
}
