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
public class RevenueTableCriteriaDTO {
    private Integer page;
    private Integer size;
    private String sort;
    private String keyword;
    private RevenueRangeDTO range;
    private LocalDate from;
    private LocalDate to;
}
