package com.vn.edufy.business.dto.admin.revenue;

import java.time.LocalDate;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RevenueComparisonFilterDTO {
    private LocalDate from;
    private LocalDate to;
    private RevenueGroupByDTO groupBy;
    private RevenueCompareToDTO compareTo;
    private RevenueRangeDTO range;
}
