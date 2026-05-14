package com.vn.edufy.business.dto.admin.revenue;

import java.math.BigDecimal;
import java.time.LocalDate;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StudentRevenueRowDTO {
    private String studentId;
    private String studentName;
    private BigDecimal totalRevenue;
    private BigDecimal refundedAmount;
    private BigDecimal netRevenue;
    private long sessionCount;
    private LocalDate lastSessionDate;
}
