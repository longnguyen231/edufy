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
public class RevenueRangeWindowDTO {
    private LocalDate from;
    private LocalDate to;
    private RevenueGroupByDTO groupBy;
}
