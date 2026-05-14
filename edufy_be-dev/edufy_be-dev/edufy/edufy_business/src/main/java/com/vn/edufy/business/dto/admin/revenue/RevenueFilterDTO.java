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
public class RevenueFilterDTO {
    private RevenueRangeDTO range;
    private LocalDate from;
    private LocalDate to;

    public RevenueRangeDTO safeRange() {
        return range == null ? RevenueRangeDTO.MONTH : range;
    }
}
