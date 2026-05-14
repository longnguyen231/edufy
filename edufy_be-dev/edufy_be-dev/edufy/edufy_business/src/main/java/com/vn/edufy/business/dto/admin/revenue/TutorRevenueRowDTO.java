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
public class TutorRevenueRowDTO {
    private String tutorId;
    private String tutorName;
    private BigDecimal totalRevenue;
    private long completedSessions;
    private BigDecimal refundedAmount;
    private BigDecimal netRevenue;
    private LocalDate lastSessionDate;
}
