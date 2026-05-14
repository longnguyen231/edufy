package com.vn.edufy.business.dto.admin.revenue;

import java.util.List;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RevenueComparisonResponseDTO {
    private RevenueRangeWindowDTO range;
    private RevenueRangeWindowDTO compareRange;
    private RevenueAggregateDTO current;
    private RevenueAggregateDTO previous;
    private RevenueDeltaDTO delta;
    private List<RevenueSeriesPointDTO> currentSeries;
    private List<RevenueSeriesPointDTO> compareSeries;
    private List<RevenueGrowthKpiDTO> growthKpis;
}
