package com.vn.edufy.business.dto.admin.revenue;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RevenueExportRequestDTO {
    private String type;
    private RevenueTableCriteriaDTO criteria;
}
