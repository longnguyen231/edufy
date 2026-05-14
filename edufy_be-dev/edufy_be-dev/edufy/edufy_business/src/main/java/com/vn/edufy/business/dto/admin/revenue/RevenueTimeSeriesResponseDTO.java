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
public class RevenueTimeSeriesResponseDTO {
    private RevenueRangeWindowDTO range;
    private List<RevenueSeriesPointDTO> series;
}
