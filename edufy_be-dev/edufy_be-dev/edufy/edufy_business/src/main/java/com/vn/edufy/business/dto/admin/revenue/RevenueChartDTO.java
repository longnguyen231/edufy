package com.vn.edufy.business.dto.admin.revenue;

import java.time.LocalDate;
import java.util.List;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RevenueChartDTO {
    private RevenueRangeDTO range;
    private LocalDate from;
    private LocalDate to;
    private List<RevenueChartPointDTO> points;
    private List<RevenueDistributionSliceDTO> distribution;
}
