package com.vn.edufy.business.dto.admin.revenue;

import java.time.Instant;
import java.util.List;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RevenueSummaryDTO {
    private List<RevenueKpiDTO> periods;
    private List<RevenueDistributionSliceDTO> distribution;
    private Instant generatedAt;
}
